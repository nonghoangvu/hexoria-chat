/**
 * renderer.js
 *
 * All terminal output goes through this module.
 * Nothing in the codebase calls process.stdout.write or console.log directly
 * for chat content -- everything routes here so layout stays consistent.
 *
 * Exports:
 *   renderMessage(currentUser, msg)   -- single chat message
 *   renderHistory(currentUser, msgs)  -- replay history on connect
 *   renderSystem(text, level)         -- info / success / warn / error line
 *   renderInfoBox(rows, width)        -- box-drawing status panel

 */

"use strict";

const { inputManager }          = require("./inputManager");
const { COLOR }                 = require("../core/constants");
const { stripAnsi, displayWidth } = require("../core/display");
const cfg                       = require("../core/config");

const c = COLOR;

function timestamp() {
  return new Date().toLocaleTimeString();
}

/**
 * Render a bordered info box using box-drawing characters.
 * Handles CJK double-width characters for correct padding.
 *
 * @param {Array<[string, string, string]>} rows  [label, value, colorCode]
 * @param {number} width  Total box width in columns (default 44)
 */
function renderInfoBox(rows, width = 44) {
  const inner = width - 2;
  const lines = [`${c.CYAN}╔${"═".repeat(inner)}╗${c.RESET}`];

  for (const [label, value, col] of rows) {
    const color   = col ?? c.RESET;
    const rawText = label ? `  ${label}  ${value}` : `  ${value}`;
    const pad     = inner - displayWidth(rawText);
    const styled  = label
      ? `  ${c.GRAY}${label}${c.RESET}  ${color}${value}${c.RESET}`
      : `  ${color}${value}${c.RESET}`;
    lines.push(`${c.CYAN}║${c.RESET}${styled}${" ".repeat(Math.max(0, pad))}${c.CYAN}║${c.RESET}`);
  }

  lines.push(`${c.CYAN}╚${"═".repeat(inner)}╝${c.RESET}`);
  return lines.join("\n");
}

/**
 * Print a system notification line with a timestamp.
 * @param {string} text
 * @param {"info"|"success"|"warn"|"error"} level
 */
function renderSystem(text, level = "info") {
  const ts  = `${c.GRAY}[${timestamp()}]${c.RESET}`;
  const map = {
    info:    `${ts}  ${c.GRAY}${text}${c.RESET}`,
    success: `${ts} ${c.BGREEN}[OK]  ${c.RESET}${c.GREEN}${text}${c.RESET}`,
    warn:    `${ts} ${c.YELLOW} ~   ${c.RESET}${c.YELLOW}${text}${c.RESET}`,
    error:   `${ts} ${c.RED}[ERR] ${c.RESET}${c.RED}${text}${c.RESET}`,
  };
  inputManager.printLine(map[level] ?? map.info);
}

/**
 * Render a single chat message.
 * Own messages are cyan; remote messages are green.
 */
function renderMessage(currentUser, msg) {
  const name    = cfg.resolveDisplayName(msg.user, currentUser);
  const isLocal = msg.user === currentUser;
  const time    = `${c.GRAY}[${msg.time}]${c.RESET}`;
  const who     = isLocal
    ? `${c.BCYAN}${name}${c.RESET}`
    : `${c.BGREEN}${name}${c.RESET}`;
  inputManager.printLine(`${time} ${who}: ${c.WHITE}${msg.message}${c.RESET}`);
}

/**
 * Replay message history on connect.
 * Uses dimmer colours to distinguish historical messages from live ones.
 */
function renderHistory(currentUser, history) {
  if (!history || !history.length) return;
  for (const msg of history) {
    const name    = cfg.resolveDisplayName(msg.user, currentUser);
    const isLocal = msg.user === currentUser;
    const time    = `${c.GRAY}[${msg.time}]${c.RESET}`;
    const who     = isLocal
      ? `${c.CYAN}${name}${c.RESET}`
      : `${c.GREEN}${name}${c.RESET}`;
    process.stdout.write(`${time} ${who}: ${c.GRAY}${msg.message}${c.RESET}\n`);
  }
}

module.exports = { renderMessage, renderHistory, renderSystem, renderInfoBox };
