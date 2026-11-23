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
  deviceId: z.string().min(3),
  deviceName: z.string().min(2),
  deviceType: z.nativeEnum(DeviceType),
});

export const UserLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  deviceId: z.string().min(3),
  deviceName: z.string().min(2),
  deviceType: z.nativeEnum(DeviceType),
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
