# Changelog

All notable changes to Terminal Chat are documented here.

---

## [Unreleased]

- Planned: configurable notification sound file

---

## [1.0.0] — 2025

### Added
- Initial release
- AES-256-GCM end-to-end encryption with PBKDF2-SHA512 key derivation
- Blind TCP relay server — zero message storage, zero plaintext access
- Local encrypted message history (`data/messages.enc`)
- Runtime key prompt — shared key never stored on disk
- Multi-language UI: English, Vietnamese, Chinese (`LANGUAGE` config)
- Windows toast notifications via SnoreToast (`node-notifier`)
- `:alert` command — sends a Windows MessageBox popup to the other machine
- `:clear` command — wipes local history on both machines simultaneously
- CJK-aware terminal rendering — correct box layout with Chinese/Japanese characters
- Configurable notification privacy (`SHOW_SENDER_NAME`, `SHOW_MESSAGE_CONTENT`)
- Configurable terminal window size (`TERMINAL_WIDTH`, `TERMINAL_HEIGHT`)
- Automatic reconnection loop with countdown display
- `pkg` packaging support — single `chat.exe` with bundled Node.js runtime
