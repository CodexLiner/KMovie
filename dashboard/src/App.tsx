import React, { useState, useEffect } from 'react';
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

function parseHash(hash: string): { tab: TabType; movieId: string | null } {
  const clean = hash.replace(/^#\/?/, '');
  const parts = clean.split('/');
  const tabCandidate = parts[0] as TabType;
  const validTabs: TabType[] = ['overview', 'movies', 'tmdb', 'uploads', 'collections', 'users', 'audit'];
  const tab: TabType = validTabs.includes(tabCandidate) ? tabCandidate : 'overview';
  const movieId = tab === 'movies' && parts[1] ? parts[1] : null;
  return { tab, movieId };
}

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

  const [routeState, setRouteState] = useState<{ tab: TabType; movieId: string | null }>(() =>
    parseHash(window.location.hash)
  );

  const [targetUploadMovieId, setTargetUploadMovieId] = useState<string | undefined>(undefined);

  // Sync hash routing
  useEffect(() => {
    const handleHashChange = () => {
      setRouteState(parseHash(window.location.hash));
    };

    window.addEventListener('hashchange', handleHashChange);
    // Initialize hash if empty
    if (!window.location.hash) {
      window.location.hash = '#/overview';
    }

    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleSelectTab = (tab: TabType) => {
    window.location.hash = `#/${tab}`;
  };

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
    window.location.hash = '#/uploads';
  };

  if (!currentUser) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  const { tab: activeTab, movieId: selectedMovieId } = routeState;

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans antialiased overflow-hidden selection:bg-purple-100">
      {/* Sidebar navigation */}
      <Sidebar activeTab={activeTab} onSelectTab={handleSelectTab} />

      {/* Main content pane */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <Navbar admin={currentUser} onLogout={handleLogout} />

        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50">
          <div className="mx-auto max-w-7xl">
            {activeTab === 'overview' && <OverviewView onNavigate={handleSelectTab} />}
            {activeTab === 'tmdb' && (
              <TMDBImportView onMovieImported={() => {}} />
            )}
            {activeTab === 'movies' && (
              <MoviesView
                initialMovieId={selectedMovieId}
                onNavigateToUploads={handleNavigateToUploads}
              />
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
