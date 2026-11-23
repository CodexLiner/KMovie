"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Database = exports.pool = void 0;
const pg_1 = require("pg");
const config_1 = require("../config");
const logger_1 = require("../core/logger");
exports.pool = new pg_1.Pool({
    connectionString: config_1.config.db.connectionString,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
});
exports.pool.on('error', (err) => {
    logger_1.logger.error('Unexpected idle client database error:', err);
});
class Database {
    static async query(text, params) {
        const start = Date.now();
        try {
            const res = await exports.pool.query(text, params);
            const duration = Date.now() - start;
            logger_1.logger.debug('Executed DB query', { text: text.substring(0, 80), duration, rows: res.rowCount });
            return res;
        }
        catch (error) {
            logger_1.logger.error('DB query error:', { text, error });
            throw error;
        }
    }
    static async getClient() {
        return exports.pool.connect();
    }
    static async healthCheck() {
        try {
            const res = await exports.pool.query('SELECT 1 as healthy');
            return res.rows[0]?.healthy === 1;
        }
        catch (err) {
            logger_1.logger.error('DB Healthcheck failed:', err);
            return false;
        }
    }
}
exports.Database = Database;
//# sourceMappingURL=pool.js.map