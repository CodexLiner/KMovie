"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CryptoUtil = void 0;
const crypto_1 = __importDefault(require("crypto"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const config_1 = require("../config");
class CryptoUtil {
    static ALGORITHM = 'aes-256-gcm';
    static async hashPassword(password) {
        const salt = await bcryptjs_1.default.genSalt(10);
        return bcryptjs_1.default.hash(password, salt);
    }
    static async comparePassword(password, hash) {
        return bcryptjs_1.default.compare(password, hash);
    }
    static sha256(data) {
        return crypto_1.default.createHash('sha256').update(data).digest('hex');
    }
    static generateRandomToken(bytes = 32) {
        return crypto_1.default.randomBytes(bytes).toString('hex');
    }
    static generateAES128Key() {
        return {
            key: crypto_1.default.randomBytes(16),
            iv: crypto_1.default.randomBytes(16),
        };
    }
    /**
     * Encrypts sensitive keys/data using master KMS key (AES-256-GCM)
     */
    static encryptWithMasterKey(plaintext) {
        const masterKey = Buffer.from(config_1.config.crypto.masterKey, 'hex');
        const iv = crypto_1.default.randomBytes(12);
        const cipher = crypto_1.default.createCipheriv(this.ALGORITHM, masterKey, iv);
        const buffer = typeof plaintext === 'string' ? Buffer.from(plaintext, 'utf-8') : plaintext;
        const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
        const tag = cipher.getAuthTag();
        // Format: iv:tag:encrypted (in base64)
        return `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
    }
    /**
     * Decrypts ciphertext encrypted with master KMS key
     */
    static decryptWithMasterKey(ciphertextPackage) {
        const masterKey = Buffer.from(config_1.config.crypto.masterKey, 'hex');
        const [ivB64, tagB64, encB64] = ciphertextPackage.split(':');
        if (!ivB64 || !tagB64 || !encB64) {
            throw new Error('Invalid encrypted package format');
        }
        const iv = Buffer.from(ivB64, 'base64');
        const tag = Buffer.from(tagB64, 'base64');
        const encrypted = Buffer.from(encB64, 'base64');
        const decipher = crypto_1.default.createDecipheriv(this.ALGORITHM, masterKey, iv);
        decipher.setAuthTag(tag);
        return Buffer.concat([decipher.update(encrypted), decipher.final()]);
    }
}
exports.CryptoUtil = CryptoUtil;
//# sourceMappingURL=crypto.js.map