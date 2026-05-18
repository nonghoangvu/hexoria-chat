/**
 * app.js -- entry point
 *
 * Startup sequence:
 *   1. Resize the terminal window.
 *   2. Show the user selection menu (title from i18n).
 *   3. Prompt for the shared encryption key (hidden input, never saved).
 *   4. Hand off to peer.js which connects and drives the chat loop.
 */

"use strict";

const readline = require("readline");

const cfg                   = require("./core/config");
const t                     = require("./i18n");
const { startPeer }         = require("./network/peer");
const { ensureHistoryFile } = require("./storage/history");
const { COLOR: c }          = require("./core/constants");
const { displayWidth }      = require("./core/display");

// ── Resize terminal ──────────────────────────────────────────────────────────
const TW = cfg.TERMINAL_WIDTH  ?? 80;
const TH = cfg.TERMINAL_HEIGHT ?? 28;
if (process.stdout.isTTY) {
  process.stdout.write(`\x1b[8;${TH};${TW}t`);
}

ensureHistoryFile();

// ── Title screen ─────────────────────────────────────────────────────────────
console.clear();

// Centre the title inside the box using display width (handles CJK double-width chars)
const BOX_INNER = 38;
const title     = t.app_title;
const padTotal  = BOX_INNER - displayWidth(title);
const padLeft   = Math.floor(padTotal / 2);
const padRight  = padTotal - padLeft;

console.log(`${c.CYAN}╔${"═".repeat(BOX_INNER)}╗${c.RESET}`);
console.log(`${c.CYAN}║${c.RESET}${" ".repeat(padLeft)}${c.BOLD}${title}${c.RESET}${" ".repeat(padRight)}${c.CYAN}║${c.RESET}`);
console.log(`${c.CYAN}╚${"═".repeat(BOX_INNER)}╝${c.RESET}`);
console.log("");

cfg.users.forEach((u, i) => {
  console.log(`  ${c.GRAY}${i + 1}.${c.RESET}  ${u.menuLabel || u.displayName}`);
});
console.log("");

// ── Step 1: pick user ────────────────────────────────────────────────────────
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

rl.question(`${c.GRAY}${t.pick_user} ${c.RESET}`, (answer) => {
  const index   = parseInt(answer, 10) - 1;
  const userCfg = cfg.users[index] ?? null;

  if (!userCfg) {
    console.log(`${c.RED}${t.invalid_selection}${c.RESET}`);
    rl.close();
    process.exit(1);
  }

  rl.close();

  // ── Step 2: key prompt (muted -- key is never displayed or saved) ──────────
  promptKey((key) => {
    if (!key || key.trim() === "") {
      process.stdout.write(`\n${c.RED}[ERR] ${t.key_empty}${c.RESET}\n`);
      process.exit(1);
    }

    cfg.CHAT_SECRET = key.trim();
    console.clear();

    startPeer(userCfg.id);
  });
});

// ── Helpers ──────────────────────────────────────────────────────────────────

function promptKey(callback) {
  process.stdout.write(`${c.GRAY}${t.key_prompt}: ${c.RESET}`);

  const rl2 = readline.createInterface({
    input:  process.stdin,
    output: new MutedStream(),
  });

  rl2.question("", (key) => {
    rl2.close();
    process.stdout.write("\n");
    callback(key);
  });
}

/** Sink that discards all writes -- used to hide the key while it is typed. */
class MutedStream {
  write()          {}
  end()            {}
  on()             { return this; }
  once()           { return this; }
  emit()           { return this; }
  removeListener() { return this; }
}
