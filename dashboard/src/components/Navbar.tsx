import React from 'react';
import { Film, LogOut, Shield } from 'lucide-react';
import { AdminUser } from '../types';

interface NavbarProps {
  admin: AdminUser | null;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ admin, onLogout }) => {
  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-800 px-6 py-3.5 flex items-center justify-between">
      {/* Brand */}
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-900/30">
          <Film className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <span className="font-extrabold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-indigo-300 to-white">
              KMOVIE
            </span>
            <span className="px-2 py-0.5 text-xs font-semibold rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
              CONSOLE
            </span>
          </div>
          <p className="text-xs text-slate-400">OTT Streaming Administration Plane</p>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-4">
        {/* Backend Connectivity Status */}
        <div className="hidden md:flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-950/40 border border-emerald-800/40 text-emerald-400 text-xs font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-400 pulse-badge"></span>
          <span>Core API :4000 Active</span>
        </div>

        {admin && (
          <div className="flex items-center space-x-3 pl-3 border-l border-slate-800">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-semibold text-slate-200">{admin.fullName || admin.email}</div>
              <div className="text-xs text-purple-400 font-mono flex items-center justify-end space-x-1">
                <Shield className="w-3 h-3" />
                <span>{admin.role}</span>
              </div>
            </div>

            <button
              onClick={onLogout}
              title="Sign Out"
              className="p-2 rounded-lg bg-slate-900 hover:bg-rose-950/60 hover:text-rose-400 border border-slate-800 transition-colors text-slate-400"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
