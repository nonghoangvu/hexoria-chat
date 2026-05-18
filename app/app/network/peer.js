/**
 * peer.js
 *
 * Manages the TCP connection to the relay server and the full chat session.
 *
 * Responsibilities:
 *   - Key verification before connecting
 *   - Reconnection loop with countdown display
 *   - Encrypt outgoing messages; decrypt incoming
 *   - Dispatch peer commands received from the other side (clear, alert)
 *   - Windows toast notifications for incoming messages
 *   - Windows popup dialog for :alert commands
 *
 * Security model:
 *   - The server only ever sees ciphertext (AES-256-GCM).
 *   - The key is never written to disk; it lives in memory only.
 *   - History is local-only: each machine maintains its own messages.enc.
 *
 * Peer command packets (plain JSON, NOT encrypted -- contain no sensitive data):
 *   { type: "clear", user, time }
 *   { type: "alert", user, message, time }
 */

"use strict";

const net   = require("net");
const path  = require("path");
const { execFile } = require("child_process");

const { WindowsToaster }   = require("node-notifier");
const cfg                  = require("../core/config");
const t                    = require("../i18n");
const { COLOR: c, CMD_CLEAR, CMD_ALERT } = require("../core/constants");
const { encrypt, decrypt } = require("../security/crypto");
const { validateMessage }  = require("../core/validator");
const { saveMessage, loadHistory, verifyKey, clearHistory } = require("../storage/history");
const { renderMessage, renderHistory, renderInfoBox, renderSystem } = require("../ui/renderer");
const { inputManager }     = require("../ui/inputManager");

const SNORE_PATH = path.join(cfg.BASE_DIR, "snoretoast-x64.exe");
const ICON_PATH  = path.join(cfg.BASE_DIR, "icon.png");

// Reusable toaster for regular message notifications
const toaster = new WindowsToaster({
  withFallback: false,
  customPath:   SNORE_PATH,
});

/**
 * Build a toast notification payload for a regular incoming message.
 * Respects SHOW_SENDER_NAME and SHOW_MESSAGE_CONTENT config flags.
 */
function buildNotification(msg, senderCfg) {
  return {
    title:   cfg.SHOW_SENDER_NAME
               ? (senderCfg?.displayName ?? msg.user)
               : t.notification_title,
    message: cfg.SHOW_MESSAGE_CONTENT
               ? msg.message
               : t.notification_body,
    icon:    ICON_PATH,
    sound:   true,
    appID:   "Terminal Chat",
  };
}

/**
 * Show a Windows MessageBox popup dialog for :alert commands.
 * Uses PowerShell so no extra dependency is needed.
 * The popup is non-blocking -- it runs in a detached child process
 * so the terminal stays responsive while the dialog is open.
 *
 * @param {string} title    Dialog title bar text
 * @param {string} message  Dialog body text
 */
function showAlertPopup(title, message) {
  // Escape single quotes inside the strings to avoid breaking the PS script
  const safeTitle   = title.replace(/'/g, "''");
  const safeMessage = message.replace(/'/g, "''");

  const script = [
    "Add-Type -AssemblyName PresentationFramework;",
    `[System.Windows.MessageBox]::Show('${safeMessage}', '${safeTitle}',`,
    "'OK', 'Warning');",
  ].join(" ");

  execFile(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-Command", script],
    { detached: true, windowsHide: false },
    () => {} // ignore result
  );
}

// Reusable info-box renderer
function drawInfoBox(userCfg, ip) {
  return renderInfoBox([
    [`${c.BOLD}APP${c.RESET}`, t.box_connected,            c.BGREEN],
    [t.box_logged_in,          userCfg?.displayName ?? "?", c.BGREEN],
    [t.box_server_ip,          ip,                           c.BGREEN],
    [t.box_tip_label,          t.box_tip_value,              c.YELLOW],
  ]);
}

/**
 * Connect to the relay server and start the chat session.
 *
 * @param {string}   currentUser   Logged-in user ID.
 * @param {Function} [onConnected] Optional callback fired once connected.
 */
function startPeer(currentUser, onConnected) {

  // ── Key verification ────────────────────────────────────────────────────
  const keyStatus = verifyKey();
  if (keyStatus === "wrong") {
    process.stdout.write(
      `\n${c.RED}[ERR] ${t.wrong_key}${c.RESET}\n` +
      `${c.GRAY}      ${t.wrong_key_hint}${c.RESET}\n\n`
    );
    process.exit(1);
  }

  const ip      = cfg.SERVER_IP;
  const port    = cfg.SERVER_PORT;
  const userCfg = cfg.users.find(u => u.id === currentUser);

  let attempts   = 0;
  let connected  = false;
  let socket     = null;
  let retryTimer = null;
  let tickTimer  = null;

  function writeStatus(text) {
    process.stdout.write(`\r\x1b[2K${text}`);
  }

  // ── Screen helpers ───────────────────────────────────────────────────────
  function drawChatScreen() {
    console.clear();
    process.stdout.write(drawInfoBox(userCfg, ip) + "\n\n");
    renderHistory(currentUser, loadHistory());
  }

  // ── Send a normal chat message ───────────────────────────────────────────
  function sendMessage(line) {
    if (!validateMessage(line)) return;
    if (!socket || socket.destroyed) {
      renderSystem(t.not_connected, "error");
      return;
    }
    const payload = {
      user:    currentUser,
      message: line.trim(),
      time:    new Date().toLocaleTimeString(),
    };
    try {
      saveMessage(payload);
      socket.write(encrypt(JSON.stringify(payload)) + "\n");
      renderMessage(currentUser, payload);
    } catch {
      renderSystem(t.send_failed, "error");
    }
  }

  // ── Handle commands typed by the local user ──────────────────────────────
  function handleCmd(line) {

    // :clear -- wipe local history and notify peer
    if (line === CMD_CLEAR) {
      clearHistory();
      console.clear();
      process.stdout.write(drawInfoBox(userCfg, ip) + "\n\n");
      if (socket && !socket.destroyed) {
        socket.write(JSON.stringify({
          type: "clear",
          user: currentUser,
          time: new Date().toLocaleTimeString(),
        }) + "\n");
      }
      renderSystem(t.history_cleared, "info");
      return;
    }

    // :alert <message> -- send urgent popup to peer
    if (line.startsWith(CMD_ALERT)) {
      const alertMsg = line.slice(CMD_ALERT.length).trim();
      if (!alertMsg) {
        renderSystem(t.alert_usage, "warn");
        return;
      }
      if (socket && !socket.destroyed) {
        socket.write(JSON.stringify({
          type:    "alert",
          user:    currentUser,
          message: alertMsg,
          time:    new Date().toLocaleTimeString(),
        }) + "\n");
      }
      renderSystem(t.alert_sent(alertMsg), "info");
      return;
    }

    // Should not reach here -- inputManager filters unknown commands
    renderSystem(t.unknown_cmd(line), "warn");
  }

  function handleExit() {
    renderSystem(t.disconnecting, "warn");
    if (socket && !socket.destroyed) socket.destroy();
    setTimeout(() => process.exit(0), 200);
  }

  // ── Handle :clear received from peer ────────────────────────────────────
  function handleRemoteClear() {
    clearHistory();
    console.clear();
    process.stdout.write(drawInfoBox(userCfg, ip) + "\n\n");
    renderSystem(t.history_cleared_remote, "warn");
  }

  // ── Handle :alert received from peer ────────────────────────────────────
  // Shows a Windows MessageBox popup dialog so it interrupts the receiver.
  // The terminal stays fully usable while the dialog is open.
  function handleRemoteAlert(parsed) {
    const senderCfg  = cfg.users.find(u => u.id === parsed.user);
    const senderName = senderCfg?.displayName ?? parsed.user;
    showAlertPopup(t.alert_title(senderName), parsed.message);
  }

  // ── TCP connection ───────────────────────────────────────────────────────
  function connect() {
    attempts++;
    writeStatus(`${c.GRAY}  ${t.connecting(attempts, cfg.MAX_RECONNECT_ATTEMPTS)}${c.RESET}`);

    socket = net.createConnection({ host: ip, port });
    let buf = "";

    global.__disconnect = () => { if (socket && !socket.destroyed) socket.destroy(); };

    socket.on("connect", () => {
      connected = true;
      attempts  = 0;
      clearTimeout(retryTimer);
      clearInterval(tickTimer);

      drawChatScreen();
      inputManager.start(sendMessage, handleExit, handleCmd);

      if (typeof onConnected === "function") onConnected();
    });

    socket.on("data", (chunk) => {
      buf += chunk.toString();
      let idx;
      while ((idx = buf.indexOf("\n")) >= 0) {
        const packet = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);
        if (!packet) continue;

        // ── Peer command packets (plain JSON with a "type" field) ───────────
        try {
          const parsed = JSON.parse(packet);
          if (parsed.type) {
            if (parsed.user !== currentUser) {
              if (parsed.type === "clear") handleRemoteClear();
              if (parsed.type === "alert") handleRemoteAlert(parsed);
            }
            continue;
          }
        } catch { /* not a control packet -- fall through to decrypt */ }

        // ── Encrypted chat message ──────────────────────────────────────────
        try {
          const msg = JSON.parse(decrypt(packet));
          if (msg.user !== currentUser) {
            saveMessage(msg);
            renderMessage(currentUser, msg);
            const senderCfg = cfg.users.find(u => u.id === msg.user);
            toaster.notify(buildNotification(msg, senderCfg));
          }
        } catch { /* malformed or wrong-key packet -- silently drop */ }
      }
    });

    socket.on("error", (err) => {
      if (err.code !== "ECONNREFUSED") {
        writeStatus(`${c.RED}[ERR] ${t.socket_error(err.code)}${c.RESET}`);
      }
    });

    socket.on("close", () => {
      if (connected) {
        renderSystem(t.disconnected, "warn");
        inputManager.stop();
        process.exit(0);
        return;
      }

      if (attempts < cfg.MAX_RECONNECT_ATTEMPTS) {
        let remaining = Math.floor(cfg.RECONNECT_DELAY / 1000);
        tickTimer = setInterval(() => {
          remaining--;
          writeStatus(`${c.GRAY}  ${t.retrying(remaining, attempts, cfg.MAX_RECONNECT_ATTEMPTS)}${c.RESET}`);
          if (remaining <= 0) clearInterval(tickTimer);
        }, 1000);

        retryTimer = setTimeout(() => {
          clearInterval(tickTimer);
          connect();
        }, cfg.RECONNECT_DELAY);
      } else {
        process.stdout.write("\n");
        process.stdout.write(`${c.RED}[ERR] ${t.max_attempts(cfg.MAX_RECONNECT_ATTEMPTS)}${c.RESET}\n`);
        process.exit(1);
      }
    });
  }

  connect();
}

module.exports = { startPeer };
