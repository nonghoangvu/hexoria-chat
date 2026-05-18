"use strict";

const { USERS, MAX_MESSAGE_LENGTH } = require("./constants");

function validateUser(user) {
  return USERS.includes(user);
}

function validateMessage(message) {
  if (!message) return false;
  if (typeof message !== "string") return false;
  if (message.trim().length === 0) return false;
  if (message.length > MAX_MESSAGE_LENGTH) return false;
  return true;
}

module.exports = { validateUser, validateMessage };
