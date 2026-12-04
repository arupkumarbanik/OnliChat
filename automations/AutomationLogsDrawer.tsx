import React from 'react';
import { X, CheckCircle2, AlertTriangle, XCircle, ShieldAlert, Clock, RefreshCw } from 'lucide-react';
import { AutomationLog } from '../../types';

interface AutomationLogsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  logs: AutomationLog[];
  loading: boolean;
  onRefresh: () => void;
}

export const AutomationLogsDrawer: React.FC<AutomationLogsDrawerProps> = ({
  isOpen,
  onClose,
  logs,
  loading,
  onRefresh,
}) => {
  if (!isOpen) return null;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'executed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
            <CheckCircle2 className="w-3 h-3" /> Executed
          </span>
        );
      case 'skipped':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/60">
            <Clock className="w-3 h-3" /> Skipped
          </span>
        );
      case 'blocked':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200/60">
            <ShieldAlert className="w-3 h-3" /> Blocked
          </span>
        );
      case 'failed':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/60">
            <XCircle className="w-3 h-3" /> Failed
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 animate-slide-left">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between bg-slate-50/70">
          <div>
            <h3 className="text-base font-bold text-slate-800">Automation Execution History</h3>
            <p className="text-xs text-slate-500">Live audit log of all evaluated triggers, actions, and safety guards.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onRefresh}
              disabled={loading}
              className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors"
              title="Refresh logs"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {logs.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm font-medium">No execution logs recorded yet</p>
              <p className="text-xs text-slate-400 mt-1">Logs will appear in real-time as visitors trigger automation rules.</p>
            </div>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 bg-slate-50/60 border border-slate-200/80 rounded-xl space-y-2 text-xs transition-colors hover:bg-slate-50"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">{log.automationName}</span>
                  {getStatusBadge(log.status)}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500">
                  <div>
                    <span className="text-slate-400">Trigger:</span> <span className="font-medium text-slate-700">{log.trigger}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Time:</span>{' '}
                    <span className="font-medium text-slate-700">
                      {new Date(log.timestamp).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </div>
                  {log.visitorId && (
                    <div>
                      <span className="text-slate-400">Visitor:</span> <span className="font-mono text-slate-600">{log.visitorId}</span>
                    </div>
                  )}
                  {log.conversationId && (
                    <div>
                      <span className="text-slate-400">Conv:</span> <span className="font-mono text-slate-600">{log.conversationId}</span>
                    </div>
                  )}
                </div>

                {log.reason && (
                  <div className="text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-100">
                    <span className="font-semibold text-slate-500">Reason:</span> {log.reason}
                  </div>
                )}

                {log.actionsExecuted && log.actionsExecuted.length > 0 && (
                  <div className="text-[11px] text-emerald-700 bg-emerald-50/50 p-2 rounded-lg border border-emerald-100 flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-emerald-800">Actions:</span>
                    {log.actionsExecuted.map((act, i) => (
                      <span key={i} className="px-1.5 py-0.5 rounded bg-white text-emerald-800 border border-emerald-200 font-mono text-[10px]">
                        {act}
                      </span>
                    ))}
                  </div>
                )}

                {log.error && (
                  <div className="text-[11px] text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-100">
                    <span className="font-semibold">Error:</span> {log.error}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
