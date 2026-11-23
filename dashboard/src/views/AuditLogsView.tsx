import React, { useEffect, useState } from 'react';
import { ApiClient } from '../api/client';
import { AuditLog } from '../types';
import { ShieldCheck, RefreshCw, Eye, AlertCircle, Loader2 } from 'lucide-react';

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
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Security & Governance Audit Trail</h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Immutable log of all administrative actions, catalog modifications, security role adjustments, and key deliveries.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <RefreshCw className="h-4 w-4" /> Refresh Logs
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">
          <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Audit Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 font-semibold">Timestamp</th>
                <th className="py-3 px-3 font-semibold">Administrator</th>
                <th className="py-3 px-3 font-semibold">Action</th>
                <th className="py-3 px-3 font-semibold">Entity Type & ID</th>
                <th className="py-3 px-3 font-semibold">IP Address</th>
                <th className="py-3 px-4 font-semibold text-right">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-red-500" />
                    <span className="mt-2 block">Loading audit trail...</span>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No administrative audit events recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-slate-400 whitespace-nowrap text-[11px] font-mono">
                      {new Date(log.created_at).toLocaleString()}
                    </td>

                    <td className="py-3 px-3 font-medium text-white whitespace-nowrap">
                      <div>
                        <span>{log.admin_name || 'System Admin'}</span>
                        <p className="text-[10px] text-slate-500">{log.admin_email}</p>
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-semibold text-red-400 border border-slate-700">
                        {log.action}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-slate-300 whitespace-nowrap">
                      <span className="font-semibold text-slate-200">{log.entity_type}</span>
                      <span className="ml-2 font-mono text-[10px] text-slate-500">{log.entity_id ? log.entity_id.substring(0, 8) + '...' : '—'}</span>
                    </td>

                    <td className="py-3 px-3 text-slate-400 whitespace-nowrap font-mono text-[11px]">
                      {log.ip_address || '127.0.0.1'}
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="rounded-lg bg-slate-800 p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
                        title="View Payload Diff"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payload Diff Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Audit Event Details</h3>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500">Action:</span>{' '}
                  <span className="font-semibold text-white">{selectedLog.action}</span>
                </div>
                <div>
                  <span className="text-slate-500">Admin:</span>{' '}
                  <span className="font-semibold text-white">{selectedLog.admin_email}</span>
                </div>
                <div>
                  <span className="text-slate-500">Entity:</span>{' '}
                  <span className="font-semibold text-white">{selectedLog.entity_type} ({selectedLog.entity_id})</span>
                </div>
                <div>
                  <span className="text-slate-500">Date:</span>{' '}
                  <span className="font-semibold text-white">{new Date(selectedLog.created_at).toLocaleString()}</span>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-400">Captured State Mutation:</span>
                <pre className="mt-2 h-64 overflow-y-auto rounded-xl border border-slate-800 bg-black/80 p-3 font-mono text-xs text-emerald-400">
                  {JSON.stringify(
                    {
                      before: selectedLog.payload_before,
                      after: selectedLog.payload_after,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700"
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

