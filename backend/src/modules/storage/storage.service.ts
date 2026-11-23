import fs from 'fs';
import path from 'path';
import { config } from '../../config';
import { logger } from '../../core/logger';
import { CryptoUtil } from '../../core/crypto';

export class StorageService {
  private static rootDir = path.resolve(config.storage.localRoot);

  static init() {
    const dirs = [
      this.rootDir,
      path.join(this.rootDir, 'masters'),
      path.join(this.rootDir, 'uploads', 'parts'),
      path.join(this.rootDir, 'hls'),
      path.join(this.rootDir, 'images'),
      path.join(this.rootDir, 'subtitles'),
      path.join(this.rootDir, 'audio'),
      path.join(this.rootDir, 'tmp', 'transcode'),
    ];
    for (const d of dirs) {
      if (!fs.existsSync(d)) {
        fs.mkdirSync(d, { recursive: true });
      }
    }
    logger.info(`Storage Manager initialized at ${this.rootDir}`);
  }

  static getAbsolutePath(storageKey: string): string {
    // Sanitize storageKey against directory traversal
    const safeKey = path.normalize(storageKey).replace(/^(\.\.(\/|\\|$))+/, '');
    return path.join(this.rootDir, safeKey);
  }

  static async savePart(uploadJobId: string, partNumber: number, buffer: Buffer): Promise<string> {
    const partDir = path.join(this.rootDir, 'uploads', 'parts', uploadJobId);
    if (!fs.existsSync(partDir)) {
      fs.mkdirSync(partDir, { recursive: true });
    }
    const partPath = path.join(partDir, `part_${String(partNumber).padStart(5, '0')}`);
    await fs.promises.writeFile(partPath, buffer);
    return path.relative(this.rootDir, partPath);
  }

  static async assembleParts(
    uploadJobId: string,
    totalParts: number,
    destinationKey: string
  ): Promise<{ sha256: string; totalSizeBytes: number }> {
    const partDir = path.join(this.rootDir, 'uploads', 'parts', uploadJobId);
    const destPath = this.getAbsolutePath(destinationKey);
    const destDir = path.dirname(destPath);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    const writeStream = fs.createWriteStream(destPath);
    let totalSizeBytes = 0;

    for (let i = 1; i <= totalParts; i++) {
      const partPath = path.join(partDir, `part_${String(i).padStart(5, '0')}`);
      if (!fs.existsSync(partPath)) {
        throw new Error(`Missing upload part #${i}`);
      }
      const data = await fs.promises.readFile(partPath);
      totalSizeBytes += data.length;
      writeStream.write(data);
    }

    await new Promise((resolve, reject) => {
      writeStream.end();
      writeStream.on('finish', () => resolve(undefined));
      writeStream.on('error', reject);
    });

    // Compute assembled SHA-256
    const assembledFileBuffer = await fs.promises.readFile(destPath);
    const sha256 = CryptoUtil.sha256(assembledFileBuffer);

    // Clean up temporary chunks
    await fs.promises.rm(partDir, { recursive: true, force: true });

    return { sha256, totalSizeBytes };
  }

  static async deleteAsset(storageKey: string): Promise<boolean> {
    const fullPath = this.getAbsolutePath(storageKey);
    if (fs.existsSync(fullPath)) {
      await fs.promises.rm(fullPath, { recursive: true, force: true });
      return true;
    }
    return false;
  }

  static async fileExists(storageKey: string): Promise<boolean> {
    return fs.existsSync(this.getAbsolutePath(storageKey));
  }

  static async readFile(storageKey: string): Promise<Buffer> {
    return fs.promises.readFile(this.getAbsolutePath(storageKey));
  }

  static getReadStream(storageKey: string, start?: number, end?: number) {
    const fullPath = this.getAbsolutePath(storageKey);
    if (!fs.existsSync(fullPath)) {
      return null;
    }
    return fs.createReadStream(fullPath, { start, end });
  }

  static async getStorageUsage() {
    const calculateDirSize = (dir: string): number => {
      if (!fs.existsSync(dir)) return 0;
      const files = fs.readdirSync(dir);
      let total = 0;
      for (const f of files) {
        const full = path.join(dir, f);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
          total += calculateDirSize(full);
        } else {
          total += stat.size;
        }
      }
      return total;
    };

    const bytesUsed = calculateDirSize(this.rootDir);
    return {
      bytesUsed,
      formatted: `${(bytesUsed / (1024 * 1024)).toFixed(2)} MB`,
    };
  }

  static async downloadAndSaveImage(
    url: string,
    subfolder: string = 'images'
  ): Promise<{ storageKey: string; publicUrl: string; fileSizeBytes: number; sha256: string }> {
    const dir = path.join(this.rootDir, subfolder);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    let ext = '.jpg';
    try {
      const parsedPath = new URL(url).pathname;
      const parsedExt = path.extname(parsedPath);
      if (parsedExt) ext = parsedExt;
    } catch (e) {
      // default to .jpg
    }

    const filename = `img_${CryptoUtil.generateRandomToken(12)}${ext}`;
    const destinationPath = path.join(dir, filename);

    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      throw new Error(`Failed to download image from ${url}: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await fs.promises.writeFile(destinationPath, buffer);

    const storageKey = `${subfolder}/${filename}`;
    const sha256 = CryptoUtil.sha256(buffer);

    return {
      storageKey,
      publicUrl: `/api/v1/storage/asset/${storageKey}`,
      fileSizeBytes: buffer.length,
      sha256,
    };
  }

  static async saveBase64Image(
    base64Data: string,
    subfolder: string = 'images',
    extension: string = 'jpg'
  ): Promise<{ storageKey: string; publicUrl: string; fileSizeBytes: number; sha256: string }> {
    const dir = path.join(this.rootDir, subfolder);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const cleanBase64 = base64Data.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    const filename = `img_${CryptoUtil.generateRandomToken(12)}.${extension}`;
    const destinationPath = path.join(dir, filename);
    await fs.promises.writeFile(destinationPath, buffer);

    const storageKey = `${subfolder}/${filename}`;
    const sha256 = CryptoUtil.sha256(buffer);

    return {
      storageKey,
      publicUrl: `/api/v1/storage/asset/${storageKey}`,
      fileSizeBytes: buffer.length,
      sha256,
    };
  }
}
