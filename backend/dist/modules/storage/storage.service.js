"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StorageService = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const config_1 = require("../../config");
const logger_1 = require("../../core/logger");
const crypto_1 = require("../../core/crypto");
class StorageService {
    static rootDir = path_1.default.resolve(config_1.config.storage.localRoot);
    static init() {
        const dirs = [
            this.rootDir,
            path_1.default.join(this.rootDir, 'masters'),
            path_1.default.join(this.rootDir, 'uploads', 'parts'),
            path_1.default.join(this.rootDir, 'hls'),
            path_1.default.join(this.rootDir, 'images'),
            path_1.default.join(this.rootDir, 'subtitles'),
            path_1.default.join(this.rootDir, 'audio'),
            path_1.default.join(this.rootDir, 'tmp', 'transcode'),
        ];
        for (const d of dirs) {
            if (!fs_1.default.existsSync(d)) {
                fs_1.default.mkdirSync(d, { recursive: true });
            }
        }
        logger_1.logger.info(`Storage Manager initialized at ${this.rootDir}`);
    }
    static getAbsolutePath(storageKey) {
        // Sanitize storageKey against directory traversal
        const safeKey = path_1.default.normalize(storageKey).replace(/^(\.\.(\/|\\|$))+/, '');
        return path_1.default.join(this.rootDir, safeKey);
    }
    static async savePart(uploadJobId, partNumber, buffer) {
        const partDir = path_1.default.join(this.rootDir, 'uploads', 'parts', uploadJobId);
        if (!fs_1.default.existsSync(partDir)) {
            fs_1.default.mkdirSync(partDir, { recursive: true });
        }
        const partPath = path_1.default.join(partDir, `part_${String(partNumber).padStart(5, '0')}`);
        await fs_1.default.promises.writeFile(partPath, buffer);
        return path_1.default.relative(this.rootDir, partPath);
    }
    static async assembleParts(uploadJobId, totalParts, destinationKey) {
        const partDir = path_1.default.join(this.rootDir, 'uploads', 'parts', uploadJobId);
        const destPath = this.getAbsolutePath(destinationKey);
        const destDir = path_1.default.dirname(destPath);
        if (!fs_1.default.existsSync(destDir)) {
            fs_1.default.mkdirSync(destDir, { recursive: true });
        }
        const writeStream = fs_1.default.createWriteStream(destPath);
        let totalSizeBytes = 0;
        for (let i = 1; i <= totalParts; i++) {
            const partPath = path_1.default.join(partDir, `part_${String(i).padStart(5, '0')}`);
            if (!fs_1.default.existsSync(partPath)) {
                throw new Error(`Missing upload part #${i}`);
            }
            const data = await fs_1.default.promises.readFile(partPath);
            totalSizeBytes += data.length;
            writeStream.write(data);
        }
        await new Promise((resolve, reject) => {
            writeStream.end();
            writeStream.on('finish', () => resolve(undefined));
            writeStream.on('error', reject);
        });
        // Compute assembled SHA-256
        const assembledFileBuffer = await fs_1.default.promises.readFile(destPath);
        const sha256 = crypto_1.CryptoUtil.sha256(assembledFileBuffer);
        // Clean up temporary chunks
        await fs_1.default.promises.rm(partDir, { recursive: true, force: true });
        return { sha256, totalSizeBytes };
    }
    static async deleteAsset(storageKey) {
        const fullPath = this.getAbsolutePath(storageKey);
        if (fs_1.default.existsSync(fullPath)) {
            await fs_1.default.promises.rm(fullPath, { recursive: true, force: true });
            return true;
        }
        return false;
    }
    static async fileExists(storageKey) {
        return fs_1.default.existsSync(this.getAbsolutePath(storageKey));
    }
    static async readFile(storageKey) {
        return fs_1.default.promises.readFile(this.getAbsolutePath(storageKey));
    }
    static getReadStream(storageKey, start, end) {
        const fullPath = this.getAbsolutePath(storageKey);
        if (!fs_1.default.existsSync(fullPath)) {
            return null;
        }
        return fs_1.default.createReadStream(fullPath, { start, end });
    }
    static async getStorageUsage() {
        const calculateDirSize = (dir) => {
            if (!fs_1.default.existsSync(dir))
                return 0;
            const files = fs_1.default.readdirSync(dir);
            let total = 0;
            for (const f of files) {
                const full = path_1.default.join(dir, f);
                const stat = fs_1.default.statSync(full);
                if (stat.isDirectory()) {
                    total += calculateDirSize(full);
                }
                else {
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
    static async downloadAndSaveImage(url, subfolder = 'images') {
        const dir = path_1.default.join(this.rootDir, subfolder);
        if (!fs_1.default.existsSync(dir)) {
            fs_1.default.mkdirSync(dir, { recursive: true });
        }
        let ext = '.jpg';
        try {
            const parsedPath = new URL(url).pathname;
            const parsedExt = path_1.default.extname(parsedPath);
            if (parsedExt)
                ext = parsedExt;
        }
        catch (e) {
            // default to .jpg
        }
        const filename = `img_${crypto_1.CryptoUtil.generateRandomToken(12)}${ext}`;
        const destinationPath = path_1.default.join(dir, filename);
        const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
        if (!response.ok) {
            throw new Error(`Failed to download image from ${url}: ${response.statusText}`);
        }
        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        await fs_1.default.promises.writeFile(destinationPath, buffer);
        const storageKey = `${subfolder}/${filename}`;
        const sha256 = crypto_1.CryptoUtil.sha256(buffer);
        return {
            storageKey,
            publicUrl: `/api/v1/storage/asset/${storageKey}`,
            fileSizeBytes: buffer.length,
            sha256,
        };
    }
    static async saveBase64Image(base64Data, subfolder = 'images', extension = 'jpg') {
        const dir = path_1.default.join(this.rootDir, subfolder);
        if (!fs_1.default.existsSync(dir)) {
            fs_1.default.mkdirSync(dir, { recursive: true });
        }
        const cleanBase64 = base64Data.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(cleanBase64, 'base64');
        const filename = `img_${crypto_1.CryptoUtil.generateRandomToken(12)}.${extension}`;
        const destinationPath = path_1.default.join(dir, filename);
        await fs_1.default.promises.writeFile(destinationPath, buffer);
        const storageKey = `${subfolder}/${filename}`;
        const sha256 = crypto_1.CryptoUtil.sha256(buffer);
        return {
            storageKey,
            publicUrl: `/api/v1/storage/asset/${storageKey}`,
            fileSizeBytes: buffer.length,
            sha256,
        };
    }
}
exports.StorageService = StorageService;
//# sourceMappingURL=storage.service.js.map