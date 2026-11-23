import React, { useEffect, useState } from 'react';
import { ApiClient } from '../api/client';
import { AuditLog } from '../types';
import { ui } from '../theme/theme';
import { RefreshCw, Eye, AlertCircle, Loader2, X } from 'lucide-react';

export const AuditLogsView: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await ApiClient.listAuditLogs();
      setLogs(res || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch audit logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Audit Logs</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable activity trail of all administrative and lifecycle operations.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className={ui.btnSecondary}
        >
          <RefreshCw className="h-3.5 w-3.5 text-slate-500" /> Refresh
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Audit Table */}
      <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className={ui.table}>
            <thead className={ui.tableHead}>
              <tr>
                <th className="py-3 px-4 font-semibold">Timestamp</th>
                <th className="py-3 px-3 font-semibold">Admin</th>
                <th className="py-3 px-3 font-semibold">Action</th>
                <th className="py-3 px-3 font-semibold">Entity</th>
                <th className="py-3 px-3 font-semibold">IP Address</th>
                <th className="py-3 px-4 font-semibold text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-purple-600" />
                    <span className="mt-2 block text-xs">Loading audit trail...</span>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-slate-400">
                    No administrative audit events recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className={ui.tableRow}>
                    <td className="py-3 px-4 text-slate-500 text-xs font-mono">
                      {new Date(log.created_at).toLocaleString()}
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-medium text-slate-800 text-xs">
                        {log.admin_name || 'System'}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">{log.admin_email}</div>
                    </td>

                    <td className="py-3 px-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {log.action}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-xs">
                      <span className="text-slate-700 font-medium">{log.entity_type}</span>
                      <p className="text-[10px] text-slate-400 font-mono truncate max-w-[140px]">
                        {log.entity_id}
                      </p>
                    </td>

                    <td className="py-3 px-3 text-xs text-slate-500 font-mono">
                      {log.ip_address || '127.0.0.1'}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className={ui.btnSecondary}
                      >
                        <Eye className="h-3.5 w-3.5 text-slate-500" /> Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payload Modal */}
      {selectedLog && (
        <div className={ui.overlay}>
          <div className={ui.modal}>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Audit Event Details</h3>
                <p className="text-xs text-slate-500">{selectedLog.action} on {selectedLog.entity_type}</p>
              </div>
              <button onClick={() => setSelectedLog(null)} className={ui.btnIcon}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div>
                  <span className="text-slate-400 block text-[11px]">Time</span>
                  <span className="font-mono text-slate-800">{new Date(selectedLog.created_at).toISOString()}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Admin</span>
                  <span className="text-slate-800">{selectedLog.admin_email}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Entity ID</span>
                  <span className="font-mono text-slate-800 text-[10px]">{selectedLog.entity_id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Client IP</span>
                  <span className="font-mono text-slate-800">{selectedLog.ip_address}</span>
                </div>
              </div>

              {selectedLog.payload_before && (
                <div>
                  <span className="text-xs font-semibold text-slate-700 block mb-1">State Before:</span>
                  <pre className="rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-700 overflow-x-auto">
                    {JSON.stringify(selectedLog.payload_before, null, 2)}
                  </pre>
                </div>
              )}

              {selectedLog.payload_after && (
                <div>
                  <span className="text-xs font-semibold text-slate-700 block mb-1">State After:</span>
                  <pre className="rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-700 overflow-x-auto">
                    {JSON.stringify(selectedLog.payload_after, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="flex justify-end p-4 border-t border-slate-100">
              <button
                onClick={() => setSelectedLog(null)}
                className={ui.btnSecondary}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
