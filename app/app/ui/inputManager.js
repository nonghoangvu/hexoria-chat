/**
 * inputManager.js
 *
 * Manages raw stdin input without OS echo.
 *
 * Key behaviours:
 *   - printLine(line) -- clears the prompt, prints the line, redraws the prompt
 *     so incoming messages never overwrite what the user is typing.
 *   - Multiline paste support: when multiple characters arrive in one data event
 *     (a paste), embedded newlines are stored in the buffer rather than
 *     triggering an immediate submit. The user presses Enter to send the block.
 *   - Only recognised commands (:exit, :clear, :alert) are routed to onCmd.
 *     Any other text starting with ":" is sent as a normal message.
 */

"use strict";

const { COLOR, CMD_EXIT, CMD_CLEAR, CMD_ALERT } = require("../core/constants");

// All valid command prefixes -- anything else starting with ":" is plain text
const KNOWN_COMMANDS = new Set([CMD_EXIT, CMD_CLEAR]);
const KNOWN_PREFIXES = [CMD_ALERT]; // commands that take arguments

class InputManager {
  constructor() {
    this._buffer   = "";
    this._prompt   = `${COLOR.CYAN}›${COLOR.RESET} `;
    this._onSubmit = null;
    this._onExit   = null;
    this._onCmd    = null;
    this._active   = false;
  }

  /**
   * @param {Function} onSubmit  Called with the text when the user presses Enter (non-command).
   * @param {Function} onExit    Called on :exit or Ctrl-C.
   * @param {Function} [onCmd]   Called with the raw command string for recognised commands.
   */
  start(onSubmit, onExit, onCmd) {
    this._onSubmit = onSubmit;
    this._onExit   = onExit || (() => process.exit(0));
    this._onCmd    = onCmd  || null;
    this._active   = true;
    this._buffer   = "";

    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding("utf8");
    process.stdin.removeAllListeners("data");
    process.stdin.on("data", (chunk) => this._handleChunk(chunk));

    this._redraw();
  }

  /** Print a line above the prompt without disrupting user input. */
  printLine(line) {
    this._clear();
    process.stdout.write(line + "\n");
    this._redraw();
  }

  /** Pause input (e.g. while a desktop alert is being shown). */
  stop() {
    this._active = false;
    if (process.stdin.isTTY) process.stdin.setRawMode(false);
    process.stdin.pause();
  }

  // ── Private ───────────────────────────────────────────────────────────────

  _handleChunk(chunk) {
    if (!this._active) return;

    if (chunk === "\u0003" || chunk === "\u0004") { this._doExit(); return; }

    // Paste detection: more than one character in a single data event
    if (chunk.length > 1) {
      const text = chunk.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
      this._buffer += text.endsWith("\n") ? text.slice(0, -1) : text;
      this._redraw();
      return;
    }

    if (chunk === "\r" || chunk === "\n") { this._submit(); return; }

    if (chunk === "\u007f" || chunk === "\b") {
      if (this._buffer.length > 0) {
        this._buffer = this._buffer.slice(0, -1);
        this._redraw();
      }
      return;
    }

    if (chunk.startsWith("\u001b")) return; // escape / arrow sequences

    if (chunk >= " " || chunk === "\t") {
      this._buffer += chunk;
      this._redraw();
    }
  }

  _submit() {
    const raw    = this._buffer;
    this._buffer = "";
    this._clear();

    const line = raw.trim();
    if (line === "") { this._redraw(); return; }

    // :exit is handled locally regardless
    if (line === CMD_EXIT) { this._doExit(); return; }

    // Only route to onCmd if the line matches a known command exactly
    // or starts with a known prefix that takes arguments.
    // Everything else (including ":vv", ":D", ":)" etc.) is a normal message.
    const isKnown =
      KNOWN_COMMANDS.has(line) ||
      KNOWN_PREFIXES.some(p => line === p || line.startsWith(p + " "));

    if (isKnown && this._onCmd) {
      this._onCmd(line);
      return;
    }

    if (this._onSubmit) this._onSubmit(line);
  }

  _doExit() {
    this.stop();
    this._clear();
    process.stdout.write("\n");
    if (this._onExit) this._onExit();
  }

  _redraw() {
    const display = this._buffer.includes("\n")
      ? "↵ " + this._buffer.split("\n").pop()
      : this._buffer;
    this._clear();
    process.stdout.write(this._prompt + display);
  }

  _clear() { process.stdout.write("\r\x1b[2K"); }
}

const inputManager = new InputManager();
module.exports = { inputManager };
