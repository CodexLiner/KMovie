import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ApiClient } from './api/client';
import { AdminUser } from './types';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { LoginView } from './views/LoginView';
import { OverviewView } from './views/OverviewView';
import { TMDBImportView } from './views/TMDBImportView';
import { MoviesView } from './views/MoviesView';
import { UploadsView } from './views/UploadsView';
import { CollectionsView } from './views/CollectionsView';
import { UsersView } from './views/UsersView';
import { AuditLogsView } from './views/AuditLogsView';
import { AdsSettingsView } from './views/AdsSettingsView';
import { MovieDetailsView } from './components/movies/MovieDetailsView';

const MovieDetailsRoute: React.FC = () => {
  const { movieId } = useParams<{ movieId: string }>();
  const navigate = useNavigate();

  if (!movieId) {
    return <Navigate to="/movies" replace />;
  }

  return (
    <MovieDetailsView
      movieId={movieId}
      onBack={() => navigate('/movies')}
      onNavigateToUploads={(mId) => navigate(`/uploads/${mId}`)}
    />
  );
};

export const AppContent: React.FC<{
  currentUser: AdminUser | null;
  onLoginSuccess: (user: AdminUser) => void;
  onLogout: () => void;
}> = ({ currentUser, onLoginSuccess, onLogout }) => {
  if (!currentUser) {
    return <LoginView onLoginSuccess={onLoginSuccess} />;
  }

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans antialiased overflow-hidden selection:bg-purple-100">
      {/* Sidebar navigation */}
      <Sidebar />

      {/* Main content pane */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <Navbar admin={currentUser} onLogout={onLogout} />

        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50">
          <div className="mx-auto max-w-7xl">
            <Routes>
              <Route path="/" element={<Navigate to="/overview" replace />} />
              <Route path="/overview" element={<OverviewView />} />
              <Route path="/movies" element={<MoviesView />} />
              <Route path="/movies/:movieId" element={<MovieDetailsRoute />} />
              <Route path="/tmdb" element={<TMDBImportView />} />
              <Route path="/uploads" element={<UploadsView />} />
              <Route path="/uploads/:movieId" element={<UploadsView />} />
              <Route path="/collections" element={<CollectionsView />} />
              <Route path="/users" element={<UsersView />} />
              <Route path="/ads" element={<AdsSettingsView />} />
              <Route path="/audit" element={<AuditLogsView />} />
              <Route path="*" element={<Navigate to="/overview" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
};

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

  const handleLoginSuccess = (user: AdminUser) => {
    setCurrentUser(user);
    localStorage.setItem('kmovie_admin_profile', JSON.stringify(user));
  };

  const handleLogout = useCallback(() => {
    ApiClient.setTokens(null, null);
    localStorage.removeItem('kmovie_admin_profile');
    setCurrentUser(null);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      handleLogout();
    };
    window.addEventListener('kmovie:unauthorized', onUnauthorized);
    return () => {
      window.removeEventListener('kmovie:unauthorized', onUnauthorized);
    };
  }, [handleLogout]);

  return (
    <BrowserRouter>
      <AppContent
        currentUser={currentUser}
        onLoginSuccess={handleLoginSuccess}
        onLogout={handleLogout}
      />
    </BrowserRouter>
  );
};

export default App;
