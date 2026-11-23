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
    <aside className="w-64 border-r border-slate-800 bg-slate-950 flex flex-col justify-between py-6 px-3 shrink-0">
      <div className="space-y-1">
        <div className="px-3 mb-3 text-xs font-semibold uppercase tracking-wider text-slate-300">
          Management Modules
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer Info */}
      <div className="px-3 py-3 border-t border-slate-900 text-xs text-slate-300 space-y-1">
        <div className="flex justify-between">
          <span>HLS Encryption</span>
          <span className="text-emerald-400">AES-128</span>
        </div>
        <div className="flex justify-between">
          <span>Max Streams</span>
          <span className="text-slate-300">2 per user</span>
        </div>
        <div className="flex justify-between">
          <span>Backend Arch</span>
          <span className="text-purple-400 font-mono">v1.0.0</span>
        </div>
      </div>
    </aside>
  );
};

