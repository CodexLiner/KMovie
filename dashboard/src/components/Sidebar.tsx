import React from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Film,
  UploadCloud,
  FolderArchive,
  Users,
  ShieldAlert,
} from 'lucide-react';

export type TabType =
  | 'overview'
  | 'tmdb'
  | 'movies'
  | 'uploads'
  | 'collections'
  | 'users'
  | 'audit';

interface SidebarProps {
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onSelectTab }) => {
  const navItems: Array<{ id: TabType; label: string; icon: React.ElementType; badge?: string }> = [
    { id: 'overview', label: 'Overview & Metrics', icon: LayoutDashboard },
    { id: 'tmdb', label: 'TMDB Ingestion', icon: Sparkles, badge: 'Live API' },
    { id: 'movies', label: 'Movie Catalog', icon: Film },
    { id: 'uploads', label: 'Upload & Encoding', icon: UploadCloud },
    { id: 'collections', label: 'Curated Rails', icon: FolderArchive },
    { id: 'users', label: 'Subscribers & Devices', icon: Users },
    { id: 'audit', label: 'Audit Trail', icon: ShieldAlert },
  ];

  return (
    <aside className="w-64 border-r border-slate-200 bg-white flex flex-col justify-between py-6 px-3 shrink-0">
      <div className="space-y-1">
        <div className="px-3 mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Management Modules
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                isActive
                  ? 'bg-purple-50 text-purple-700 font-semibold border border-purple-200 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-purple-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer Info */}
      <div className="px-3 py-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1.5">
        <div className="flex justify-between">
          <span>HLS Encryption</span>
          <span className="font-semibold text-emerald-600">AES-128</span>
        </div>
        <div className="flex justify-between">
          <span>Max Streams</span>
          <span className="text-slate-600">2 per user</span>
        </div>
        <div className="flex justify-between">
          <span>Security Architecture</span>
          <span className="font-mono text-purple-700 font-semibold">Zero-Trust</span>
        </div>
      </div>
    </aside>
  );
};

