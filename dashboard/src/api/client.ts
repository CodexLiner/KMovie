const API_BASE = '/api/v1';

interface RequestOptions extends RequestInit {
  _isRetry?: boolean;
}

export class ApiClient {
  private static token: string | null = localStorage.getItem('kmovie_admin_token');
  private static refreshToken: string | null = localStorage.getItem('kmovie_admin_refresh_token');
  private static refreshPromise: Promise<string | null> | null = null;

  static setToken(token: string | null) {
    this.setTokens(token);
  }

  static setTokens(accessToken: string | null, refreshToken?: string | null) {
    this.token = accessToken;
    if (accessToken) {
      localStorage.setItem('kmovie_admin_token', accessToken);
    } else {
      localStorage.removeItem('kmovie_admin_token');
    }

    if (refreshToken !== undefined) {
      this.refreshToken = refreshToken;
      if (refreshToken) {
        localStorage.setItem('kmovie_admin_refresh_token', refreshToken);
      } else {
        localStorage.removeItem('kmovie_admin_refresh_token');
      }
    }
  }

  static getToken(): string | null {
    return this.token;
  }

  static getRefreshToken(): string | null {
    return this.refreshToken;
  }

  private static async refreshAccessToken(): Promise<string | null> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        if (!this.refreshToken) {
          return null;
        }

        const res = await fetch(`${API_BASE}/auth/token/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            refreshToken: this.refreshToken,
            deviceId: 'admin-portal',
          }),
        });

        const json = await res.json();
        if (res.ok && json.success && json.data?.accessToken) {
          this.setTokens(json.data.accessToken, json.data.refreshToken);
          return json.data.accessToken;
        }

        this.setTokens(null, null);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('kmovie:unauthorized'));
        }
        return null;
      } catch {
        this.setTokens(null, null);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('kmovie:unauthorized'));
        }
        return null;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  private static async requestRaw<T>(endpoint: string, options: RequestOptions = {}): Promise<{ data: T; meta?: any }> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    if (!(options.body instanceof FormData) && !(options.body instanceof Blob) && options.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (response.status === 401 && !options._isRetry && this.refreshToken && !endpoint.includes('/auth/')) {
      const newToken = await this.refreshAccessToken();
      if (newToken) {
        return this.requestRaw<T>(endpoint, {
          ...options,
          _isRetry: true,
          headers: {
            ...headers,
            Authorization: `Bearer ${newToken}`,
          },
        });
      }
    }

    const json = await response.json();

    if (!response.ok || !json.success) {
      const errorMsg = json.error?.message || `Request failed with status ${response.status}`;
      throw new Error(errorMsg);
    }

    return { data: json.data, meta: json.meta };
  }

  private static async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const res = await this.requestRaw<T>(endpoint, options);
    return res.data;
  }

  // System Config & Branding
  static async getSystemConfig() {
    return this.request<{
      platformName: string;
      shortName: string;
      tagline: string;
      version: string;
      logo: { type: string; name: string; accentColor: string };
      theme: Record<string, string>;
      features: Record<string, any>;
    }>('/system/config');
  }

  // Genres (Dynamic Catalog)
  static async getGenres() {
    return this.request<Array<{ id: number; name: string; slug: string }>>('/movies/genres');
  }

  // Image Upload (Direct poster/backdrop)
  static async uploadMovieImage(movieId: string, type: 'poster' | 'backdrop', imageBase64: string) {
    return this.request<{ assetId: string; storageKey: string; publicUrl: string }>(
      `/movies/admin/${movieId}/images`,
      {
        method: 'POST',
        body: JSON.stringify({ type, imageBase64 }),
      }
    );
  }

  // Auth
  static async login(email: string, pass: string) {
    return this.request<{ accessToken: string; refreshToken: string; admin: any }>('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password: pass }),
    });
  }

  // Analytics
  static async getAnalytics() {
    return this.request<any>('/admin/analytics/overview');
  }

  // Movies
  static async listMovies(params: { status?: string; contentType?: string; search?: string; page?: number; limit?: number } = {}) {
    const cleanParams: Record<string, string> = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') cleanParams[k] = String(v);
    });
    const qs = new URLSearchParams(cleanParams).toString();
    return this.request<any[]>(`/movies/admin/list?${qs}`);
  }

  static async listMoviesPaginated(params: {
    status?: string;
    contentType?: 'MOVIE' | 'SERIES';
    search?: string;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
    page?: number;
    limit?: number;
  } = {}) {
    const cleanParams: Record<string, string> = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') cleanParams[k] = String(v);
    });
    const qs = new URLSearchParams(cleanParams).toString();
    const res = await this.requestRaw<any[]>(`/movies/admin/list?${qs}`);
    return {
      items: res.data || [],
      meta: (res.meta || { page: params.page || 1, limit: params.limit || 20, total: 0, totalPages: 1 }) as {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      },
    };
  }

  static async getMovie(id: string) {
    return this.request<any>(`/movies/admin/${id}`);
  }

  static async createMovie(data: any) {
    return this.request<any>('/movies/admin', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  static async updateMovie(id: string, data: any) {
    return this.request<any>(`/movies/admin/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  static async deleteMovie(id: string) {
    return this.request<any>(`/movies/admin/${id}`, {
      method: 'DELETE',
    });
  }

  // Publishing
  static async publishMovie(id: string) {
    return this.request<any>(`/admin/movies/${id}/publish`, { method: 'POST' });
  }

  static async scheduleMovie(id: string, scheduledAt: string) {
    return this.request<any>(`/admin/movies/${id}/schedule`, {
      method: 'POST',
      body: JSON.stringify({ scheduledAt }),
    });
  }

  static async unpublishMovie(id: string, reason?: string) {
    return this.request<any>(`/admin/movies/${id}/unpublish`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }

  static async archiveMovie(id: string) {
    return this.request<any>(`/admin/movies/${id}/archive`, { method: 'POST' });
  }

  static async restoreMovie(id: string) {
    return this.request<any>(`/admin/movies/${id}/restore`, { method: 'POST' });
  }

  // TMDB
  static async searchTMDB(
    params:
      | {
          query: string;
          type?: 'all' | 'movie' | 'tv';
          language?: string;
          year?: number | string;
          page?: number;
        }
      | string,
    page = 1
  ) {
    if (typeof params === 'string') {
      return this.request<any[]>(
        `/admin/tmdb/search?query=${encodeURIComponent(params)}&page=${page}`
      );
    }
    const queryParts: string[] = [`query=${encodeURIComponent(params.query)}`];
    if (params.type && params.type !== 'all') queryParts.push(`type=${params.type}`);
    if (params.language) queryParts.push(`language=${encodeURIComponent(params.language)}`);
    if (params.year) queryParts.push(`year=${params.year}`);
    if (params.page) queryParts.push(`page=${params.page}`);
    return this.request<any[]>(`/admin/tmdb/search?${queryParts.join('&')}`);
  }

  static async importTMDB(tmdbId: number, mediaType: 'movie' | 'tv' = 'movie') {
    return this.request<any>('/admin/tmdb/import', {
      method: 'POST',
      body: JSON.stringify({ tmdbId, mediaType }),
    });
  }

  static async getTMDBPreview(tmdbId: number, mediaType: 'movie' | 'tv' = 'movie') {
    return this.request<any>(`/admin/tmdb/preview/${tmdbId}?type=${mediaType}`);
  }

  static async refreshTMDB(movieId: string) {
    return this.request<any>(`/admin/tmdb/refresh/${movieId}`, { method: 'POST' });
  }

  static async findMissingSeriesUpdates(seriesId: string) {
    return this.request<any>(`/admin/tmdb/series/${seriesId}/missing`);
  }

  static async syncMissingSeriesUpdates(
    seriesId: string,
    body: {
      syncAll?: boolean;
      seasonNumbers?: number[];
      episodes?: Array<{ seasonNumber: number; episodeNumbers: number[] }>;
    } = { syncAll: true }
  ) {
    return this.request<any>(`/admin/tmdb/series/${seriesId}/sync-missing`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  // Uploads
  static async initiateUpload(data: { movieId: string; episodeId?: string; fileName: string; fileSizeBytes: number; totalParts: number }) {
    return this.request<any>('/admin/uploads/initiate', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  static async uploadPart(uploadJobId: string, partNumber: number, buffer: Blob) {
    return this.request<any>(`/admin/uploads/${uploadJobId}/part/${partNumber}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: buffer,
    });
  }

  static async completeUpload(uploadJobId: string, expectedSha256?: string) {
    return this.request<any>(`/admin/uploads/${uploadJobId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ expectedSha256 }),
    });
  }

  static async getProcessingJob(jobId: string) {
    return this.request<any>(`/admin/processing/${jobId}`);
  }

  static async retryProcessingJob(jobId: string) {
    return this.request<any>(`/admin/processing/${jobId}/retry`, { method: 'POST' });
  }

  // Collections
  static async listCollections() {
    return this.request<any[]>('/collections/public');
  }

  static async getCollection(id: string) {
    return this.request<any>(`/collections/admin/${id}`);
  }

  static async createCollection(data: any) {
    return this.request<any>('/collections/admin', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  static async updateCollection(id: string, data: any) {
    return this.request<any>(`/collections/admin/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  static async deleteCollection(id: string) {
    return this.request<any>(`/collections/admin/${id}`, {
      method: 'DELETE',
    });
  }

  static async addMovieToCollection(collectionId: string, movieId: string, sortOrder: number = 0) {
    return this.request<any>(`/collections/admin/${collectionId}/movies`, {
      method: 'POST',
      body: JSON.stringify({ movieId, sortOrder }),
    });
  }

  static async removeMovieFromCollection(collectionId: string, movieId: string) {
    return this.request<any>(`/collections/admin/${collectionId}/movies/${movieId}`, {
      method: 'DELETE',
    });
  }

  static async reorderCollectionMovies(collectionId: string, orders: { movieId: string; sortOrder: number }[]) {
    return this.request<any>(`/collections/admin/${collectionId}/movies/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ orders }),
    });
  }

  static async duplicateMovie(id: string) {
    return this.request<any>(`/movies/admin/${id}/duplicate`, { method: 'POST' });
  }

  static async bulkMovieAction(action: 'PUBLISH' | 'UNPUBLISH' | 'ARCHIVE' | 'DELETE', movieIds: string[], reason?: string) {
    return this.request<any>('/movies/admin/bulk', {
      method: 'POST',
      body: JSON.stringify({ action, movieIds, reason }),
    });
  }

  // Subtitles
  static async addSubtitle(movieId: string, data: { languageCode: string; label: string; content?: string; storageKey?: string; isDefault?: boolean }) {
    return this.request<any>(`/movies/admin/${movieId}/subtitles`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  static async deleteSubtitle(movieId: string, subtitleId: string) {
    return this.request<any>(`/movies/admin/${movieId}/subtitles/${subtitleId}`, {
      method: 'DELETE',
    });
  }

  static async setDefaultSubtitle(movieId: string, subtitleId: string) {
    return this.request<any>(`/movies/admin/${movieId}/subtitles/${subtitleId}/default`, {
      method: 'PATCH',
    });
  }

  // Audio Tracks
  static async addAudioTrack(movieId: string, data: { languageCode: string; label: string; audioCodec?: string; channels?: number; storageKey: string; isDefault?: boolean }) {
    return this.request<any>(`/movies/admin/${movieId}/audio`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  static async deleteAudioTrack(movieId: string, audioId: string) {
    return this.request<any>(`/movies/admin/${movieId}/audio/${audioId}`, {
      method: 'DELETE',
    });
  }

  static async setDefaultAudioTrack(movieId: string, audioId: string) {
    return this.request<any>(`/movies/admin/${movieId}/audio/${audioId}/default`, {
      method: 'PATCH',
    });
  }

  // Series Seasons & Episodes
  static async createSeason(seriesId: string, data: { seasonNumber: number; title?: string; overview?: string }) {
    return this.request<any>(`/movies/admin/${seriesId}/seasons`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  static async updateSeason(
    seriesId: string,
    seasonId: string,
    data: { seasonNumber?: number; title?: string; overview?: string | null }
  ) {
    return this.request<any>(`/movies/admin/${seriesId}/seasons/${seasonId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  static async deleteSeason(seriesId: string, seasonId: string) {
    return this.request<any>(`/movies/admin/${seriesId}/seasons/${seasonId}`, {
      method: 'DELETE',
    });
  }

  static async createEpisode(
    seriesId: string,
    seasonId: string,
    data: { episodeNumber: number; title: string; overview?: string; runtimeMinutes?: number; stillStorageKey?: string; status?: string }
  ) {
    return this.request<any>(`/movies/admin/${seriesId}/seasons/${seasonId}/episodes`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  static async updateEpisode(
    seriesId: string,
    episodeId: string,
    data: { episodeNumber?: number; title?: string; overview?: string | null; runtimeMinutes?: number | null; stillStorageKey?: string | null; status?: string }
  ) {
    return this.request<any>(`/movies/admin/${seriesId}/episodes/${episodeId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  static async deleteEpisode(seriesId: string, episodeId: string) {
    return this.request<any>(`/movies/admin/${seriesId}/episodes/${episodeId}`, {
      method: 'DELETE',
    });
  }

  // Preview & Streaming
  static async createAdminPreviewSession(movieId: string, episodeId?: string) {
    return this.request<{ sessionToken: string; movieId: string; episodeId?: string | null; title: string; streamUrl: string; expiresAt: string; isPreview: boolean }>(
      '/playback/admin/preview-session',
      {
        method: 'POST',
        body: JSON.stringify({ movieId, ...(episodeId ? { episodeId } : {}) }),
      }
    );
  }

  static async compareTMDB(movieId: string) {
    return this.request<any>(`/admin/tmdb/compare/${movieId}`);
  }

  static async getMovieAuditLogs(movieId: string) {
    return this.request<any[]>(`/auth/admin/audit-logs?entityType=MOVIE&entityId=${movieId}&limit=50`);
  }

  // Users & Audit
  static async listUsers(page = 1) {
    return this.request<any[]>(`/auth/admin/users?page=${page}`);
  }

  static async updateUserStatus(userId: string, status: string, reason?: string) {
    return this.request<any>(`/auth/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason }),
    });
  }

  static async listAuditLogs(page = 1) {
    return this.request<any[]>(`/auth/admin/audit-logs?page=${page}`);
  }

  // Ads & Monetization Settings
  static async getAdsSettings() {
    return this.request<any>('/admin/ads/settings');
  }

  static async updateAdsSettings(data: {
    adsEnabled?: boolean;
    hideForPremium?: boolean;
    provider?: 'GOOGLE_IMA_VAST' | 'GOOGLE_IMA_VMAP';
    vastAdTagUrl?: string | null;
    vmapAdTagUrl?: string | null;
    preRollEnabled?: boolean;
    midRollEnabled?: boolean;
    postRollEnabled?: boolean;
    midRollIntervalSeconds?: number;
    skipOffsetSeconds?: number;
  }) {
    return this.request<any>('/admin/ads/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }
}

