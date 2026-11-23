import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { config } from '../config';

export class CryptoUtil {
  private static readonly ALGORITHM = 'aes-256-gcm';

  static async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
  }

  static async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static sha256(data: string | Buffer): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  static generateRandomToken(bytes: number = 32): string {
    return crypto.randomBytes(bytes).toString('hex');
  }

  static generateAES128Key(): { key: Buffer; iv: Buffer } {
    return {
      key: crypto.randomBytes(16),
      iv: crypto.randomBytes(16),
    };
  }

  /**
   * Encrypts sensitive keys/data using master KMS key (AES-256-GCM)
   */
  static encryptWithMasterKey(plaintext: Buffer | string): string {
    const masterKey = Buffer.from(config.crypto.masterKey, 'hex');
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(this.ALGORITHM, masterKey, iv);
    
    const buffer = typeof plaintext === 'string' ? Buffer.from(plaintext, 'utf-8') : plaintext;
    const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
    const tag = cipher.getAuthTag();

    // Format: iv:tag:encrypted (in base64)
    return `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
  }

  /**
   * Decrypts ciphertext encrypted with master KMS key
   */
  static decryptWithMasterKey(ciphertextPackage: string): Buffer {
    const masterKey = Buffer.from(config.crypto.masterKey, 'hex');
    const [ivB64, tagB64, encB64] = ciphertextPackage.split(':');
    if (!ivB64 || !tagB64 || !encB64) {
      throw new Error('Invalid encrypted package format');
    }

    const iv = Buffer.from(ivB64, 'base64');
    const tag = Buffer.from(tagB64, 'base64');
    const encrypted = Buffer.from(encB64, 'base64');

    const decipher = crypto.createDecipheriv(this.ALGORITHM, masterKey, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]);
  }
}

