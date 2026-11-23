import React from 'react';
import { Film, LogOut, Shield } from 'lucide-react';
import { AdminUser } from '../types';
import { useSystemConfig } from '../theme/theme';

interface NavbarProps {
  admin: AdminUser | null;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ admin, onLogout }) => {
  const config = useSystemConfig();

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-slate-200/80 px-6 py-2.5 flex items-center justify-between shadow-2xs">
      {/* Brand */}
      <div className="flex items-center space-x-3">
        <div className="w-7 h-7 rounded-lg bg-purple-600 flex items-center justify-center text-white shadow-xs">
          <Film className="w-3.5 h-3.5" />
        </div>
        <div className="flex items-center space-x-2">
          <span className="font-bold text-sm tracking-tight text-slate-900">
            {config.platformName}
          </span>
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
            Admin
          </span>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-4">
        {admin && (
          <div className="flex items-center space-x-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-semibold text-slate-800">{admin.fullName || admin.email}</div>
              <div className="text-[10px] text-purple-700 font-medium flex items-center justify-end space-x-1">
                <Shield className="w-3 h-3 text-purple-600" />
                <span>{admin.role}</span>
              </div>
            </div>

            <button
              onClick={onLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg bg-white hover:bg-rose-50 hover:text-rose-600 border border-slate-200 transition-colors text-slate-500 shadow-2xs"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
