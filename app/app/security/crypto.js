/**
 * crypto.js -- AES-256-GCM with PBKDF2 key derivation
 *
 * Key derivation:
 *   - salt  = PBKDF2(CHAT_SECRET, "salt:" + CHAT_SECRET, 100_000, sha512)
 *             Fixed but secret-dependent: two different secrets produce
 *             completely different salts, so rainbow tables are useless.
 *   - key   = PBKDF2(CHAT_SECRET, salt, 100_000, sha512) -> 32 bytes
 *
 * Decryption with a wrong key will always throw because GCM auth tag
 * verification fails -- there is no silent wrong-output path.
 */

"use strict";

const crypto = require("crypto");
const cfg    = require("../core/config");

const ALGORITHM  = "aes-256-gcm";
const ITERATIONS = 100_000;
const KEYLEN     = 32; // bytes (256-bit)
const DIGEST     = "sha512";

// Derive a secret-dependent salt so an attacker cannot precompute anything
// without already knowing CHAT_SECRET.
function deriveSalt(secret) {
  return crypto.pbkdf2Sync(secret, "salt:" + secret, ITERATIONS, 32, DIGEST);
}

// Derive the AES key. Result is cached for the lifetime of the process.
let _cachedKey = null;
function getKey() {
  if (_cachedKey) return _cachedKey;
  const secret = cfg.CHAT_SECRET;
  const salt   = deriveSalt(secret);
  _cachedKey   = crypto.pbkdf2Sync(secret, salt, ITERATIONS, KEYLEN, DIGEST);
  return _cachedKey;
}

function encrypt(text) {
  const iv      = crypto.randomBytes(16);
  const cipher  = crypto.createCipheriv(ALGORITHM, getKey(), iv);
  let out       = cipher.update(text, "utf8", "hex");
  out          += cipher.final("hex");
  const tag     = cipher.getAuthTag();
  return JSON.stringify({
    iv:      iv.toString("hex"),
    tag:     tag.toString("hex"),
    content: out,
  });
}

/**
 * Decrypt a payload produced by encrypt().
 * Throws if the key is wrong or the data is tampered -- GCM auth tag fails.
 */
function decrypt(payload) {
  const p        = JSON.parse(payload);
  const decipher = crypto.createDecipheriv(ALGORITHM, getKey(), Buffer.from(p.iv, "hex"));
  decipher.setAuthTag(Buffer.from(p.tag, "hex"));
  let out  = decipher.update(p.content, "hex", "utf8");
  out     += decipher.final("utf8"); // throws here if key or tag is wrong
  return out;
}

module.exports = { encrypt, decrypt };
