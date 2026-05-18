/**
 * app/core/config.js -- internal config loader
 *
 * When running as a pkg executable, __dirname points inside the virtual snapshot.
 * config.js must be read from the real directory next to the exe on disk.
 */

"use strict";

const path = require("path");

// Base directory: folder containing the exe (pkg) or the project root (node)
const BASE_DIR = process.pkg
  ? path.dirname(process.execPath)
  : path.join(__dirname, "../..");

let userConfig = {};
try {
  const cfgPath = path.join(BASE_DIR, "config.js");
  delete require.cache[cfgPath]; // always read the latest version
  userConfig = require(cfgPath);
} catch {
  // config.js not found -- fall back to defaults
}

const cfg = {
  // ── Network ──────────────────────────────────────────────────────────────
  SERVER_IP:              userConfig.SERVER_IP              ?? "127.0.0.1",
  SERVER_PORT:            userConfig.SERVER_PORT            ?? 8080,

  // ── Security (injected at runtime by app.js, never read from disk) ───────
  CHAT_SECRET:            null,

  // ── Locale ───────────────────────────────────────────────────────────────
  LANGUAGE:               userConfig.LANGUAGE               ?? "en",

  // ── Connection behavior ───────────────────────────────────────────────────
  RECONNECT_DELAY:       (userConfig.RECONNECT_DELAY_SEC    ?? 5) * 1000,
  MAX_RECONNECT_ATTEMPTS: userConfig.MAX_RECONNECT_ATTEMPTS ?? 10,
  MAX_MESSAGE_LENGTH:     userConfig.MAX_MESSAGE_LENGTH      ?? 1000,

  // ── Terminal window size (characters) ────────────────────────────────────
  TERMINAL_WIDTH:         userConfig.TERMINAL_WIDTH          ?? 80,
  TERMINAL_HEIGHT:        userConfig.TERMINAL_HEIGHT         ?? 28,

  // ── Notification display ──────────────────────────────────────────────────
  // Show the sender's name as the notification title
  SHOW_SENDER_NAME:       userConfig.SHOW_SENDER_NAME        ?? true,
  // Show the actual message text in the notification body
  SHOW_MESSAGE_CONTENT:   userConfig.SHOW_MESSAGE_CONTENT    ?? true,
  // Custom notification title when SHOW_SENDER_NAME is false
  NOTIFICATION_TITLE:     userConfig.NOTIFICATION_TITLE      ?? "New Message",
  // Custom notification body when SHOW_MESSAGE_CONTENT is false
  NOTIFICATION_BODY:      userConfig.NOTIFICATION_BODY       ?? "You have a new message",

  // ── Users ─────────────────────────────────────────────────────────────────
  users: Array.isArray(userConfig.users) && userConfig.users.length >= 1
    ? userConfig.users
    : [
        { id: "userA", displayName: "User A", selfLabel: "Me" },
        { id: "userB", displayName: "User B", selfLabel: "Me" },
      ],

  BASE_DIR,
};

cfg.resolveDisplayName = function (senderId, currentUserId) {
  const user = cfg.users.find(u => u.id === senderId);
  if (!user) return senderId;
  if (senderId === currentUserId) return user.selfLabel || "Me";
  return user.displayName || senderId;
};

module.exports = cfg;
