import { Database } from '../../database/pool';
import { logger } from '../../core/logger';
import { AuditAction, AuditEntityType } from '../../core/enums';

export interface AuditLogEntry {
  adminId: string;
  action: AuditAction | string;
  entityType: AuditEntityType | string;
  entityId: string;
  ipAddress: string;
  userAgent?: string;
  payloadBefore?: any;
  payloadAfter?: any;
}

export class AuditService {
  static async log(entry: AuditLogEntry): Promise<void> {
    try {
      await Database.query(
        `INSERT INTO admin_audit_logs 
          (admin_id, action, entity_type, entity_id, ip_address, user_agent, payload_before, payload_after)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          entry.adminId,
          entry.action,
          entry.entityType,
          entry.entityId,
          entry.ipAddress,
          entry.userAgent || null,
          entry.payloadBefore ? JSON.stringify(entry.payloadBefore) : null,
          entry.payloadAfter ? JSON.stringify(entry.payloadAfter) : null,
        ]
      );
      logger.info(`Audit Log: [${entry.action}] on ${entry.entityType}:${entry.entityId} by Admin:${entry.adminId}`);
    } catch (error) {
      logger.error('Failed to write audit log:', error);
    }
  }

  static async listLogs(filters: {
    adminId?: string;
    entityType?: string;
    entityId?: string;
    page?: number;
    limit?: number;
  }) {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const limit = filters.limit && filters.limit > 0 ? filters.limit : 20;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: any[] = [];

    if (filters.adminId) {
      params.push(filters.adminId);
      conditions.push(`l.admin_id = $${params.length}`);
    }
    if (filters.entityType) {
      params.push(filters.entityType);
      conditions.push(`l.entity_type = $${params.length}`);
    }
    if (filters.entityId) {
      params.push(filters.entityId);
      conditions.push(`l.entity_id = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await Database.query(
      `SELECT COUNT(*) as total FROM admin_audit_logs l ${whereClause}`,
      params
    );
    const total = parseInt(countRes.rows[0].total, 10);

    params.push(limit, offset);
    const dataRes = await Database.query(
      `SELECT l.*, a.email as admin_email, a.full_name as admin_name
       FROM admin_audit_logs l
       JOIN administrators a ON l.admin_id = a.id
       ${whereClause}
       ORDER BY l.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    return {
      items: dataRes.rows,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
