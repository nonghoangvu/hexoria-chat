"use strict";

const cfg = require("./core/config");

const langs = {
  en: {
    // Startup screen
    app_title:              "SECURE TERMINAL CHAT",
    pick_user:              "Who are you?",
    key_prompt:             "Key",
    key_empty:              "Key cannot be empty.",
    invalid_selection:      "Invalid selection.",
    disconnecting:          "Disconnecting...",

    // Connection
    wrong_key:              "Wrong key -- cannot decrypt local history.",
    wrong_key_hint:         "Make sure both machines use the same key.",
    connecting:             (cur, max) => `Connecting... (${cur}/${max})`,
    retrying:               (s, cur, max) => `Retrying in ${s}s... (${cur}/${max})`,
    not_connected:          "Not connected -- message not sent",
    send_failed:            "Failed to send message",
    socket_error:           (code) => `Socket error: ${code}`,
    max_attempts:           (max) => `Could not reach server after ${max} attempts.`,
    disconnected:           "Disconnected from server",

    // Info box
    box_connected:          "Connected",
    box_logged_in:          "Logged in as:",
    box_server_ip:          "Server IP:",
    box_tip_label:          "Tip:",
    box_tip_value:          ":exit  :clear  :alert <msg>",

    // Commands
    history_cleared:        "History cleared",
    history_cleared_remote: "History cleared by the other user",
    alert_sent:             (msg) => `Alert sent: ${msg}`,
    alert_usage:            "Usage: :alert <message>",
    unknown_cmd:            (cmd) => `Unknown command: ${cmd}`,

    // Desktop alert notification
    alert_title:            (sender) => `⚠ URGENT from ${sender}`,

    // Toast notification fallbacks
    notification_title:     "New Message",
    notification_body:      "You have a new message",
  },

  vi: {
    app_title:              "CHAT TERMINAL BẢO MẬT",
    pick_user:              "Bạn là ai?",
    key_prompt:             "Mật khẩu",
    key_empty:              "Mật khẩu không được để trống.",
    invalid_selection:      "Lựa chọn không hợp lệ.",
    disconnecting:          "Đang ngắt kết nối...",

    wrong_key:              "Sai mật khẩu -- không thể giải mã lịch sử.",
    wrong_key_hint:         "Đảm bảo cả hai máy dùng cùng một mật khẩu.",
    connecting:             (cur, max) => `Đang kết nối... (${cur}/${max})`,
    retrying:               (s, cur, max) => `Thử lại sau ${s}s... (${cur}/${max})`,
    not_connected:          "Chưa kết nối -- tin nhắn chưa được gửi",
    send_failed:            "Gửi tin nhắn thất bại",
    socket_error:           (code) => `Lỗi kết nối: ${code}`,
    max_attempts:           (max) => `Không thể kết nối server sau ${max} lần thử.`,
    disconnected:           "Đã ngắt kết nối khỏi server",

    box_connected:          "Đã kết nối",
    box_logged_in:          "Đăng nhập:",
    box_server_ip:          "Server IP:",
    box_tip_label:          "Lệnh:",
    box_tip_value:          ":exit  :clear  :alert <msg>",

    history_cleared:        "Đã xóa lịch sử trò chuyện",
    history_cleared_remote: "Người kia đã xóa lịch sử trò chuyện",
    alert_sent:             (msg) => `Đã gửi cảnh báo: ${msg}`,
    alert_usage:            "Cú pháp: :alert <nội dung>",
    unknown_cmd:            (cmd) => `Lệnh không hợp lệ: ${cmd}`,

    alert_title:            (sender) => `⚠ KHẨN CẤP từ ${sender}`,

    notification_title:     "Tin nhắn mới",
    notification_body:      "Bạn có một tin nhắn mới",
  },

  zh: {
    app_title:              "安全终端聊天",
    pick_user:              "你是谁？",
    key_prompt:             "密钥",
    key_empty:              "密钥不能为空。",
    invalid_selection:      "选择无效。",
    disconnecting:          "正在断开连接...",

    wrong_key:              "密钥错误 -- 无法解密本地记录。",
    wrong_key_hint:         "请确保两台设备使用相同的密钥。",
    connecting:             (cur, max) => `连接中... (${cur}/${max})`,
    retrying:               (s, cur, max) => `${s} 秒后重试... (${cur}/${max})`,
    not_connected:          "未连接 -- 消息未发送",
    send_failed:            "消息发送失败",
    socket_error:           (code) => `连接错误：${code}`,
    max_attempts:           (max) => `尝试 ${max} 次后仍无法连接服务器。`,
    disconnected:           "已与服务器断开连接",

    box_connected:          "已连接",
    box_logged_in:          "登录为：",
    box_server_ip:          "服务器 IP：",
    box_tip_label:          "提示：",
    box_tip_value:          ":exit  :clear  :alert <msg>",

    history_cleared:        "聊天记录已清除",
    history_cleared_remote: "对方已清除聊天记录",
    alert_sent:             (msg) => `已发送紧急通知：${msg}`,
    alert_usage:            "用法：:alert <内容>",
    unknown_cmd:            (cmd) => `未知命令：${cmd}`,

    alert_title:            (sender) => `⚠ 来自 ${sender} 的紧急消息`,

    notification_title:     "新消息",
    notification_body:      "你收到一条新消息",
  },
};

module.exports = langs[cfg.LANGUAGE] ?? langs["en"];
