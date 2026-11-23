import React, { useState } from 'react';
import { Film, Lock, Mail, AlertCircle, Loader2 } from 'lucide-react';
import { ApiClient } from '../api/client';
import { AdminUser } from '../types';
import { useSystemConfig, ui } from '../theme/theme';

interface LoginViewProps {
  onLoginSuccess: (admin: AdminUser) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const config = useSystemConfig();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await ApiClient.login(email, password);
      ApiClient.setTokens(data.accessToken, data.refreshToken);
      onLoginSuccess(data.admin);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = () => {
    setEmail('superadmin@kmovie.com');
    setPassword('SuperAdminSecret123!');
  };

  return (
    <div className="min-h-screen bg-slate-50/70 flex flex-col justify-center items-center px-4">
      <div className="w-full max-w-sm bg-white border border-slate-200/80 rounded-2xl p-8 shadow-sm">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="w-11 h-11 mx-auto mb-3 rounded-xl bg-purple-600 flex items-center justify-center text-white shadow-xs">
            <Film className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">{config.platformName} Console</h1>
          <p className="text-xs text-slate-500 mt-1">{config.tagline || 'Administration Plane'}</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className={ui.label}>Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@kmovie.com"
                className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors shadow-2xs"
              />
            </div>
          </div>

          <div>
            <label className={ui.label}>Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors shadow-2xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full ${ui.btnPrimary} py-2 mt-2`}
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 text-center">
          <button
            type="button"
            onClick={handleFillDemo}
            className="text-xs text-purple-700 font-medium hover:underline"
          >
            Fill Demo Admin Credentials
          </button>
        </div>
      </div>
    </div>
  );
};
