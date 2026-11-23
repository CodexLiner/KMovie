"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserStatusUpdateSchema = exports.PasswordResetSchema = exports.TokenRefreshSchema = exports.UserLoginSchema = exports.UserRegisterSchema = exports.AdminLoginSchema = void 0;
const zod_1 = require("zod");
const enums_1 = require("../../core/enums");
exports.AdminLoginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(8),
});
exports.UserRegisterSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(8),
    fullName: zod_1.z.string().min(2).optional(),
    deviceId: zod_1.z.string().min(3).default('default_device'),
    deviceName: zod_1.z.string().min(2).default('Default Client Device'),
    deviceType: zod_1.z.nativeEnum(enums_1.DeviceType).default(enums_1.DeviceType.WEB),
});
exports.UserLoginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(8),
    deviceId: zod_1.z.string().min(3).default('default_device'),
    deviceName: zod_1.z.string().min(2).default('Default Client Device'),
    deviceType: zod_1.z.nativeEnum(enums_1.DeviceType).default(enums_1.DeviceType.WEB),
});
exports.TokenRefreshSchema = zod_1.z.object({
    refreshToken: zod_1.z.string().min(10),
    deviceId: zod_1.z.string().min(3),
});
exports.PasswordResetSchema = zod_1.z.object({
    newPassword: zod_1.z.string().min(8),
});
exports.UserStatusUpdateSchema = zod_1.z.object({
    status: zod_1.z.nativeEnum(enums_1.UserStatus),
    reason: zod_1.z.string().optional(),
});
//# sourceMappingURL=auth.dto.js.map