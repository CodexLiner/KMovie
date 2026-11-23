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
import { useSystemConfig } from '../theme/theme';

export type TabType =
  | 'overview'
  | 'movies'
  | 'tmdb'
  | 'uploads'
  | 'collections'
  | 'users'
  | 'audit';

interface SidebarProps {
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onSelectTab }) => {
  const config = useSystemConfig();

  const navItems: Array<{ id: TabType; label: string; icon: React.ElementType }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'movies', label: 'Movies', icon: Film },
    { id: 'tmdb', label: 'TMDB Import', icon: Sparkles },
    { id: 'uploads', label: 'Uploads', icon: UploadCloud },
    { id: 'collections', label: 'Collections', icon: FolderArchive },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'audit', label: 'Audit Logs', icon: ShieldAlert },
  ];

  return (
    <aside className="w-56 border-r border-slate-200/80 bg-white flex flex-col justify-between py-5 px-3 shrink-0 select-none">
      <div className="space-y-1">
        <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Navigation
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-purple-50 text-purple-700 font-semibold border border-purple-200/60 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <Icon className={`w-4 h-4 ${isActive ? 'text-purple-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer Info */}
      <div className="px-3 py-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1.5">
        <div className="flex justify-between items-center">
          <span>Security</span>
          <span className="font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/50 text-[10px]">
            AES-128
          </span>
        </div>
        <div className="flex justify-between items-center text-[10px] text-slate-400">
          <span>Version</span>
          <span>v{config.version}</span>
        </div>
      </div>
    </aside>
  );
};
