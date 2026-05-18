/**
 * display.js
 *
 * Terminal display utilities shared across the codebase.
 */

"use strict";

/** Strip ANSI escape codes to get the raw printable string. */
function stripAnsi(str) {
  return str.replace(/\x1b\[[0-9;]*m/g, "");
}

/**
 * Calculate the true terminal display width of a string.
 * CJK characters (Chinese, Japanese, Korean) each occupy 2 columns.
 * All other characters occupy 1 column.
 */
function displayWidth(str) {
  const plain = stripAnsi(str);
  let width = 0;
  for (const ch of plain) {
    const cp = ch.codePointAt(0);
    if (
      (cp >= 0x1100  && cp <= 0x115F)  ||
      (cp >= 0x2E80  && cp <= 0x303E)  ||
      (cp >= 0x3041  && cp <= 0x33BF)  ||
      (cp >= 0x33FF  && cp <= 0xA4CF)  ||
      (cp >= 0xA960  && cp <= 0xA97F)  ||
      (cp >= 0xAC00  && cp <= 0xD7FF)  ||
      (cp >= 0xF900  && cp <= 0xFAFF)  ||
      (cp >= 0xFE10  && cp <= 0xFE1F)  ||
      (cp >= 0xFE30  && cp <= 0xFE6F)  ||
      (cp >= 0xFF00  && cp <= 0xFF60)  ||
      (cp >= 0xFFE0  && cp <= 0xFFE6)  ||
      (cp >= 0x1B000 && cp <= 0x1B0FF) ||
      (cp >= 0x1F004 && cp <= 0x1F0CF) ||
      (cp >= 0x1F200 && cp <= 0x1F2FF) ||
      (cp >= 0x20000 && cp <= 0x2A6DF) ||
      (cp >= 0x2A700 && cp <= 0x2CEAF) ||
      (cp >= 0x2CEB0 && cp <= 0x2EBEF) ||
      (cp >= 0x2F800 && cp <= 0x2FA1F)
    ) {
      width += 2;
    } else {
      width += 1;
    }
  }
  return width;
}

module.exports = { stripAnsi, displayWidth };
