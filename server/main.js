/**
 * main.js
 * Blind TCP relay -- forwards encrypted packets between peers.
 * Does not decrypt, store, or log any message content.
 */

"use strict";

const net = require("net");

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 8080;

const c = {
  RESET:  "\x1b[0m",
  BOLD:   "\x1b[1m",
  GRAY:   "\x1b[90m",
  CYAN:   "\x1b[36m",
  GREEN:  "\x1b[92m",
  YELLOW: "\x1b[93m",
  RED:    "\x1b[31m",
};

const peers   = new Set();
const buffers = new WeakMap();

function broadcast(sender, rawLine) {
  for (const peer of peers) {
    if (peer !== sender && !peer.destroyed) {
      peer.write(rawLine + "\n");
    }
  }
}

function addrOf(socket) {
  return (socket.remoteAddress || "").replace(/^::ffff:/, "") + ":" + socket.remotePort;
}

function now() {
  return new Date().toLocaleTimeString();
}

const server = net.createServer((socket) => {
  const addr = addrOf(socket);
  peers.add(socket);
  buffers.set(socket, "");

  process.stdout.write(`${c.GREEN}[OK]${c.RESET}  connected    ${c.CYAN}${addr}${c.RESET}  [${now()}]  (${peers.size} online)\n`);



  socket.on("data", (chunk) => {
    let buf = buffers.get(socket) + chunk.toString();
    let idx;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;

      try {
        const parsed = JSON.parse(line);

        if (parsed.type === "peer_connected") {
          broadcast(socket, line);
          continue;
        }
      } catch { /* encrypted packet -- forward as-is */ }

      broadcast(socket, line);
    }
    buffers.set(socket, buf);
  });

  socket.on("error", (err) => {
    if (err.code !== "ECONNRESET") {
      process.stdout.write(`${c.RED}[ERR] ${addr}: ${err.code}${c.RESET}\n`);
    }
  });

  socket.on("close", () => {
    peers.delete(socket);
    process.stdout.write(`${c.YELLOW} ~ ${c.RESET}  disconnected ${c.CYAN}${addr}${c.RESET}  [${now()}]  (${peers.size} online)\n`);
  });
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    process.stdout.write(`${c.RED}[ERR] Port ${PORT} is already in use.${c.RESET}\n`);
    process.exit(1);
  } else {
    process.stdout.write(`${c.RED}[ERR] ${err.code}${c.RESET}\n`);
  }
});

server.listen(PORT, "0.0.0.0", () => {
  process.stdout.write(
    `\n${c.CYAN}╔══════════════════════════════════╗${c.RESET}\n` +
    `${c.CYAN}║${c.RESET}      ${c.BOLD}SECURE CHAT  ·  Server${c.RESET}       ${c.CYAN}║${c.RESET}\n` +
    `${c.CYAN}╚══════════════════════════════════╝${c.RESET}\n\n` +
    `${c.GREEN}[OK]${c.RESET}  listening on port ${c.BOLD}${PORT}${c.RESET}\n\n`
  );
});

function shutdown() {
  process.stdout.write(`\n${c.YELLOW} ~ ${c.RESET}  shutting down...\n`);
  for (const peer of peers) {
    if (!peer.destroyed) peer.destroy();
  }
  server.close(() => process.exit(0));
}

process.on("SIGINT",  shutdown);
process.on("SIGTERM", shutdown);
