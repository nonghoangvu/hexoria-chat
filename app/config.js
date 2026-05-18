/**
 * config.js
 * Edit this file to configure the chat app.
 * CHAT_SECRET is NOT stored here -- it is entered at runtime when the app starts.
 */

module.exports = {

  // ── Server ────────────────────────────────────────────────────────────────
  // IP address of the machine running server/main.js
  SERVER_IP:   "192.168.100.196",
  SERVER_PORT: 8080,

  // ── Users ─────────────────────────────────────────────────────────────────
  users: [
    {
      id:          "vu.nh",
      displayName: "黄雨",
      selfLabel:   "黄雨",
      menuLabel:   "我是丈夫",
    },
    {
      id:          "minh.lt",
      displayName: "明明",
      selfLabel:   "明明",
      menuLabel:   "我是妻子",
    },
  ],

  // ── Connection behavior ───────────────────────────────────────────────────
  RECONNECT_DELAY_SEC:    5,
  MAX_RECONNECT_ATTEMPTS: 10,
  MAX_MESSAGE_LENGTH:     1000,

  // ── Language ──────────────────────────────────────────────────────────────
  // Supported values: "en", "vi", "zh"
  // Notification fallback text also follows this language setting.
  LANGUAGE: "zh",

  // ── Terminal window size ──────────────────────────────────────────────────
  // Width and height in characters
  TERMINAL_WIDTH:  80,
  TERMINAL_HEIGHT: 28,

  // ── Notifications ─────────────────────────────────────────────────────────
  // true  = show sender's display name as the notification title
  // false = show a generic title in the selected LANGUAGE
  SHOW_SENDER_NAME:     false,

  // true  = show the actual message text in the notification body
  // false = show a generic body text in the selected LANGUAGE
  SHOW_MESSAGE_CONTENT: false,

};
