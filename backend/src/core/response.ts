import { Response } from 'express';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    [key: string]: any;
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  timestamp: string;
}

export class ResponseUtil {
  static success<T>(res: Response, data: T, statusCode: number = 200, meta?: any): Response {
    const body: ApiResponse<T> = {
      success: true,
      data,
      ...(meta ? { meta } : {}),
      timestamp: new Date().toISOString(),
    };
    return res.status(statusCode).json(body);
  }

  static error(res: Response, statusCode: number, code: string, message: string, details?: any): Response {
    const body: ApiResponse = {
      success: false,
      error: {
        code,
        message,
        details: details || null,
      },
      timestamp: new Date().toISOString(),
    };
    return res.status(statusCode).json(body);
  }
}

