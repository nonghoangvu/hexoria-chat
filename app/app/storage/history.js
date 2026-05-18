/**
 * history.js
 *
 * Manages the local encrypted message history (data/messages.enc).
 * Every line in the file is an AES-256-GCM encrypted JSON object.
 * The file lives next to the executable -- never inside the pkg snapshot.
 *
 * Exports:
 *   ensureHistoryFile() -- create the file/directory if missing
 *   saveMessage(msg)    -- append one encrypted message
 *   loadHistory()       -- return all decrypted messages as an array
 *   clearHistory()      -- wipe the file (keep the file, empty contents)
 *   verifyKey()         -- "ok" | "wrong" (checks first line with current key)
 */

"use strict";

const fs   = require("fs");
const path = require("path");

const { encrypt, decrypt } = require("../security/crypto");
const cfg = require("../core/config");

const HISTORY_FILE = path.join(cfg.BASE_DIR, "data", "messages.enc");

function ensureHistoryFile() {
  try {
    const dir = path.dirname(HISTORY_FILE);
    if (!fs.existsSync(dir))          fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(HISTORY_FILE)) fs.writeFileSync(HISTORY_FILE, "");
  } catch (err) {
    console.error("Cannot initialise history file:", err.message);
  }
}

function saveMessage(msg) {
  try {
    fs.appendFileSync(HISTORY_FILE, encrypt(JSON.stringify(msg)) + "\n");
  } catch (err) {
    console.error("Cannot save message:", err.message);
  }
}

function clearHistory() {
  try {
    ensureHistoryFile();
    fs.writeFileSync(HISTORY_FILE, "");
  } catch (err) {
    console.error("Cannot clear history:", err.message);
  }
}

function loadHistory() {
  try {
    ensureHistoryFile();
    return fs.readFileSync(HISTORY_FILE, "utf8")
      .split("\n")
      .filter(Boolean)
      .flatMap(line => {
        try   { return [JSON.parse(decrypt(line))]; }
        catch { return []; }
      });
  } catch {
    return [];
  }
}

function verifyKey() {
  try {
    ensureHistoryFile();
    const lines = fs.readFileSync(HISTORY_FILE, "utf8").split("\n").filter(Boolean);
    if (lines.length === 0) return "ok";
    decrypt(lines[0]);
    return "ok";
  } catch {
    return "wrong";
  }
}

module.exports = { ensureHistoryFile, saveMessage, clearHistory, loadHistory, verifyKey };
