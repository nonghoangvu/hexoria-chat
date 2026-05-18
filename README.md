# Terminal Chat

A lightweight, encrypted peer-to-peer chat application that runs entirely in the terminal. Designed for private communication over a local network with zero message storage on any server.

> Built by **Hexoria** — internal tooling for secure, low-overhead communication.

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Infrastructure Requirements](#infrastructure-requirements)
- [Message Flow](#message-flow)
- [Getting Started](#getting-started)
- [Commands](#commands)
- [Configuration](#configuration)
- [Packaging as Executable](#packaging-as-executable)
- [Security Model](#security-model)
- [License](#license)

---

## Overview

Terminal Chat is a two-party encrypted chat system built on Node.js. It uses a relay server that acts as a blind middleman — the server never sees plaintext. All encryption and decryption happens exclusively on the client machines.

Key properties:

- End-to-end encrypted with **AES-256-GCM**
- Shared key is **never stored on disk** — entered at runtime only
- Message history is **local only** — each machine holds its own encrypted log
- The relay server **cannot read** any message content
- Deleting local history is permanent — no recovery from the server
- Windows desktop notifications with optional popup alerts

---

## Architecture

![Architecture](docs/architecture.svg)

```
┌─────────────────────────────────────────────────────────┐
│                     LOCAL NETWORK                       │
│                                                         │
│   Machine A                         Machine B           │
│  ┌──────────────┐                 ┌──────────────┐      │
│  │  chat.exe    │                 │  chat.exe    │      │
│  │              │    ciphertext   │              │      │
│  │  AES-256-GCM │◄───────────────►│  AES-256-GCM │      │
│  │  encrypt     │                 │  decrypt     │      │
│  │              │                 │              │      │
│  │  data/       │                 │  data/       │      │
│  │  messages.enc│                 │  messages.enc│      │
│  └──────┬───────┘                 └──────┬───────┘      │
│         │                               │               │
│         └──────────────┬────────────────┘               │
│                        │                                │
│               ┌────────▼────────┐                       │
│               │   Relay Server  │                       │
│               │   (blind TCP)   │                       │
│               │                 │                       │
│               │  forwards only  │                       │
│               │  no decryption  │                       │
│               │  no storage     │                       │
│               └─────────────────┘                       │
└─────────────────────────────────────────────────────────┘
```

### Component Map

| Component | Role |
|---|---|
| `app/` | Client application — runs on each user's machine |
| `server/` | Relay server — forwards encrypted packets, reads nothing |
| `config.js` | User-editable configuration (outside the executable) |
| `data/messages.enc` | Local encrypted message history (one file per machine) |

---

## Technology Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 18 |
| Encryption | AES-256-GCM + PBKDF2 (SHA-512, 100,000 iterations) |
| Transport | Raw TCP socket |
| Notifications | node-notifier (SnoreToast) + PowerShell MessageBox |
| Packaging | pkg |
| Language | JavaScript (CommonJS) |

---

## Infrastructure Requirements

### Relay Server

| Requirement | Detail |
|---|---|
| Machine | Any machine on the same LAN (can be one of the two chat users) |
| OS | Windows / Linux / macOS |
| Runtime | Node.js 18+ |
| Port | `8080` (default, configurable via `PORT` env variable) |
| Inbound rule | Allow TCP on the chosen port from both client IPs |

### Client Machines

| Requirement | Detail |
|---|---|
| OS | Windows 10 / 11 |
| Runtime | Not required — bundled inside the executable |
| Network | Must reach the relay server IP on the configured port |
| Files needed | `chat.exe`, `config.js`, `icon.png`, `snoretoast-x64.exe`, `data/` |

---

## Message Flow

![Message Flow](docs/message-flow.svg)

```
User types a message and presses Enter
        │
        ▼
  inputManager captures raw input
        │
        ▼
  message is validated (length, type)
        │
        ▼
  payload is encrypted with AES-256-GCM
  { user, message, time }  →  ciphertext
        │
        ▼
  ciphertext is written to local messages.enc
        │
        ▼
  ciphertext is sent over TCP to relay server
        │
        ▼
  relay server broadcasts raw ciphertext to all other peers
        │
        ▼
  receiving machine decrypts with its own key
        │
        ▼
  decrypted message is saved to local messages.enc
        │
        ▼
  message is rendered in the terminal
  Windows toast notification is fired
```

### Alert Flow (`:alert`)

```
Sender types :alert <message>
        │
        ▼
  plain-text JSON packet { type: "alert", user, message, time }
  is sent to relay server  (no encryption -- no sensitive data)
        │
        ▼
  relay broadcasts to peer
        │
        ▼
  receiver shows a Windows MessageBox popup dialog
  (non-blocking -- terminal stays usable)
```

---

## Getting Started

### 1. Run the Relay Server

On the machine that will act as the relay:

```bash
cd server
npm install       # first time only
node main.js
```

To use a custom port:

```bash
PORT=9000 node main.js
```

The server logs each connection and disconnection. It does not log message content.

### 2. Configure the Client

Edit `config.js` on each client machine:

```js
SERVER_IP:   "192.168.1.100",   // IP of the machine running the server
SERVER_PORT: 8080,
```

See [Configuration](#configuration) for all available options.

### 3. Run the Client

**Development (Node.js required):**

```bash
cd app
npm install       # first time only
node app/app.js
```

**Production (packaged executable):**

```
Double-click chat.exe
```

At startup:

1. Select which user you are from the menu
2. Enter the shared encryption key (input is hidden)
3. The app connects and loads local message history

---

## Commands

Commands are typed directly in the chat input and begin with `:`.

| Command | Description |
|---|---|
| `:exit` | Disconnect and close the app |
| `:clear` | Wipe local message history on both machines |
| `:alert <message>` | Send an urgent popup dialog to the other machine |

Any input that does not match a known command is sent as a regular chat message, including text that starts with `:` but is not a recognised command (e.g. `:)`, `:D`).

---

## Configuration

All configuration is done in `config.js`. This file lives outside the executable and can be edited without rebuilding.

### Server

```js
SERVER_IP:   "192.168.1.100",  // relay server IP address
SERVER_PORT: 8080,             // relay server port
```

### Users

```js
users: [
  {
    id:          "alice",             // unique internal identifier
    displayName: "Alice",             // shown in chat and notifications
    selfLabel:   "Me",                // how you appear to yourself
    menuLabel:   "Alice (Machine A)", // shown in the startup menu
  },
],
```

### Behaviour

```js
RECONNECT_DELAY_SEC:    5,     // seconds between reconnection attempts
MAX_RECONNECT_ATTEMPTS: 10,    // give up after this many failures
MAX_MESSAGE_LENGTH:     1000,  // character limit per message
```

### Language

```js
LANGUAGE: "en",  // "en" | "vi" | "zh"
```

All UI text, system messages, and notification fallback strings follow this setting.

### Terminal Window

```js
TERMINAL_WIDTH:  80,  // width in characters
TERMINAL_HEIGHT: 28,  // height in characters
```

### Notifications

```js
// true  = use sender's display name as the notification title
// false = use a generic title in the selected language
SHOW_SENDER_NAME:     true,

// true  = show the actual message text in the notification body
// false = show generic body text in the selected language
SHOW_MESSAGE_CONTENT: true,
```

---

## Packaging as Executable

Install the packaging tool globally (one time):

```bash
npm install -g pkg
```

Build the executable from the `app/` directory:

```bash
cd app
npm install
pkg . --output dist/chat.exe
```

### Required Files for Distribution

After building, distribute the following folder. All five items are required:

```
chat/
├── chat.exe                  required — the application
├── config.js                 required — edit this to configure the app
├── icon.png                  required — notification icon
├── snoretoast-x64.exe        required — Windows toast notification binary
│                                        copy from: node_modules/node-notifier/vendor/snoreToast/
└── data/                     required — empty folder, app writes messages.enc here
```

> `snoretoast-x64.exe` must be copied manually after the build. It cannot be bundled inside the executable because Windows cannot launch a binary from inside a pkg snapshot.

---

## Security Model

| Aspect | Detail |
|---|---|
| Algorithm | AES-256-GCM (authenticated encryption) |
| Key derivation | PBKDF2-SHA512, 100,000 iterations, secret-dependent salt |
| Key storage | Never written to disk — lives in process memory only |
| Wrong key | GCM auth tag verification fails immediately — no silent wrong output |
| Server access | Relay server receives and forwards ciphertext only |
| History access | Local `messages.enc` is unreadable without the correct key |
| History deletion | Permanent — server holds no copy |

**Threat model note:** The shared key must be exchanged out-of-band (in person, by phone, etc.). Anyone who obtains the compiled executable without the key cannot decrypt history or send authenticated messages.

---

## License

Copyright © 2025 **Hexoria**. All rights reserved.

This software is proprietary and confidential. Unauthorised copying, distribution, modification, or use of this software, in whole or in part, is strictly prohibited without the express written permission of Hexoria.

See [LICENSE](LICENSE) for full terms.
