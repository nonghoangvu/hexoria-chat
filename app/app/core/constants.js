"use strict";

const cfg = require("./config");

module.exports = {
  USERS:              cfg.users.map(u => u.id),
  MAX_MESSAGE_LENGTH: cfg.MAX_MESSAGE_LENGTH,

  // Built-in commands
  CMD_EXIT:  ":exit",
  CMD_CLEAR: ":clear",
  CMD_ALERT: ":alert",

  COLOR: {
    RESET:   "\x1b[0m",
    DIM:     "\x1b[2m",
    BOLD:    "\x1b[1m",
    CYAN:    "\x1b[36m",
    GREEN:   "\x1b[32m",
    YELLOW:  "\x1b[33m",
    RED:     "\x1b[31m",
    WHITE:   "\x1b[37m",
    GRAY:    "\x1b[90m",
    BCYAN:   "\x1b[96m",
    BGREEN:  "\x1b[92m",
    BYELLOW: "\x1b[93m",
  },
};
