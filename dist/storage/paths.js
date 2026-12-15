import { existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
export function packageRoot() {
    return join(fileURLToPath(new URL('../..', import.meta.url)));
}
export function dataRoot() {
    const override = process.env.EDUAIOT_MASKER_HOME;
    if (override && override.trim() !== '')
        return override.trim();
    return join(homedir(), '.eduaiot-masker');
}
export function ensureDir(path) {
    if (!existsSync(path))
        mkdirSync(path, { recursive: true });
    return path;
}
export function mappingPath() {
    return join(ensureDir(dataRoot()), 'mapping.json');
}
export function dictPath() {
    return join(ensureDir(dataRoot()), 'dictionary.json');
}
export function keyPath() {
    return join(ensureDir(dataRoot()), 'key.bin');
}
export function defaultOutputRoot() {
    return ensureDir(join(dataRoot(), 'output'));
}
export function nerVendorDir() {
    return join(packageRoot(), 'vendor', 'ner');
}
//# sourceMappingURL=paths.js.map