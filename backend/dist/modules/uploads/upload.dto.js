"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompleteUploadSchema = exports.InitiateUploadSchema = void 0;
const zod_1 = require("zod");
exports.InitiateUploadSchema = zod_1.z.object({
    movieId: zod_1.z.string().uuid(),
    fileName: zod_1.z.string().min(3),
    fileSizeBytes: zod_1.z.number().int().positive(),
    mimeType: zod_1.z.string().default('video/mp4'),
    totalParts: zod_1.z.number().int().positive().default(1),
});
exports.CompleteUploadSchema = zod_1.z.object({
    expectedSha256: zod_1.z.string().length(64).optional(),
});
//# sourceMappingURL=upload.dto.js.map