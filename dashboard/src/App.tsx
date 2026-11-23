import React, { useState } from 'react';
import { ApiClient } from './api/client';
import { AdminUser } from './types';
import { Navbar } from './components/Navbar';
import { Sidebar, TabType } from './components/Sidebar';
import { LoginView } from './views/LoginView';
import { OverviewView } from './views/OverviewView';
import { TMDBImportView } from './views/TMDBImportView';
import { MoviesView } from './views/MoviesView';
import { UploadsView } from './views/UploadsView';
import { CollectionsView } from './views/CollectionsView';
import { UsersView } from './views/UsersView';
import { AuditLogsView } from './views/AuditLogsView';

export const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(() => {
    const saved = localStorage.getItem('kmovie_admin_profile');
    if (saved && ApiClient.getToken()) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [targetUploadMovieId, setTargetUploadMovieId] = useState<string | undefined>(undefined);

  const handleLoginSuccess = (user: AdminUser) => {
    setCurrentUser(user);
    localStorage.setItem('kmovie_admin_profile', JSON.stringify(user));
  };

  const handleLogout = () => {
    ApiClient.setToken(null);
    localStorage.removeItem('kmovie_admin_profile');
    setCurrentUser(null);
  };

  const handleNavigateToUploads = (movieId: string) => {
    setTargetUploadMovieId(movieId);
    setActiveTab('uploads');
  };

  if (!currentUser) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="flex h-screen bg-[#080b11] text-slate-100 font-sans antialiased overflow-hidden selection:bg-red-500/30">
      {/* Sidebar navigation */}
      <Sidebar activeTab={activeTab} onSelectTab={setActiveTab} />

      {/* Main content pane */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <Navbar admin={currentUser} onLogout={handleLogout} />

        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-gradient-to-b from-[#0a0f18] to-[#080b11]">
          <div className="mx-auto max-w-7xl">
            {activeTab === 'overview' && <OverviewView onNavigate={setActiveTab} />}
            {activeTab === 'tmdb' && (
              <TMDBImportView onMovieImported={() => {}} />
            )}
            {activeTab === 'movies' && (
              <MoviesView onNavigateToUploads={handleNavigateToUploads} />
            )}
            {activeTab === 'uploads' && (
              <UploadsView initialMovieId={targetUploadMovieId} />
            )}
            {activeTab === 'collections' && <CollectionsView />}
            {activeTab === 'users' && <UsersView />}
            {activeTab === 'audit' && <AuditLogsView />}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
