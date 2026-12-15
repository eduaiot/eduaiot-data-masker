import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { keyPath } from './paths.js';
function loadOrCreateKey() {
    const path = keyPath();
    if (existsSync(path)) {
        const raw = readFileSync(path);
        if (raw.length === 32)
            return raw;
    }
    const key = randomBytes(32);
    writeFileSync(path, key, { mode: 0o600 });
    return key;
}
export function encryptJson(value) {
    const key = loadOrCreateKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const plain = Buffer.from(JSON.stringify(value), 'utf8');
    const enc = Buffer.concat([cipher.update(plain), cipher.final()]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, tag, enc]).toString('base64');
}
export function decryptJson(payload) {
    const key = loadOrCreateKey();
    const buf = Buffer.from(payload, 'base64');
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const data = buf.subarray(28);
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
    return JSON.parse(plain);
}
export function fingerprint(text) {
    return createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 16);
}
//# sourceMappingURL=crypto.js.map