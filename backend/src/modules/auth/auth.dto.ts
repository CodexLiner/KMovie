import { z } from 'zod';
import { UserStatus, DeviceType } from '../../core/enums';

export const AdminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const UserRegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2).optional(),
  deviceId: z.string().min(3).default('default_device'),
  deviceName: z.string().min(2).default('Default Client Device'),
  deviceType: z.nativeEnum(DeviceType).default(DeviceType.WEB),
});

export const UserLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  deviceId: z.string().min(3).default('default_device'),
  deviceName: z.string().min(2).default('Default Client Device'),
  deviceType: z.nativeEnum(DeviceType).default(DeviceType.WEB),
});

export const GoogleSignInSchema = z.object({
  idToken: z.string().min(10),
  deviceId: z.string().min(3).default('default_device'),
  deviceName: z.string().min(2).default('Default Client Device'),
  deviceType: z.nativeEnum(DeviceType).default(DeviceType.ANDROID_MOBILE),
});

export const TokenRefreshSchema = z.object({
  refreshToken: z.string().min(10),
  deviceId: z.string().min(3),
});

export const PasswordResetSchema = z.object({
  newPassword: z.string().min(8),
});

export const UserStatusUpdateSchema = z.object({
  status: z.nativeEnum(UserStatus),
  reason: z.string().optional(),
});
