"use strict";

const cfg = require("./config");

function validateUser(user) {
  return cfg.users.some(u => u.id === user);
}

function validateMessage(message) {
  if (!message) return false;
  if (typeof message !== "string") return false;
  if (message.trim().length === 0) return false;
  if (message.length > cfg.MAX_MESSAGE_LENGTH) return false;
  return true;
}

module.exports = { validateUser, validateMessage };
