import React, { useState } from 'react';
import { ApiClient } from '../../api/client';
import { Movie } from '../../types';
import {
  X,
  Save,
  AlertTriangle,
  Plus,
  Trash2,
  Film,
  Image,
  Tag,
  Users,
  Globe,
  Star,
  DollarSign
} from 'lucide-react';

interface Props {
  movie: Movie;
  onClose: () => void;
  onSaved: () => void;
}

const AVAILABLE_GENRES = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 36, name: 'History' },
  { id: 27, name: 'Horror' },
  { id: 10402, name: 'Music' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Science Fiction' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'War' },
  { id: 37, name: 'Western' },
];

export const MovieEditDrawer: React.FC<Props> = ({ movie, onClose, onSaved }) => {
  const [activeSection, setActiveSection] = useState<'basic' | 'images' | 'classification' | 'cast' | 'external'>('basic');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [hasChanges, setHasChanges] = useState(false);

  // Form state
  const [title, setTitle] = useState(movie.title || '');
  const [originalTitle, setOriginalTitle] = useState(movie.original_title || '');
  const [overview, setOverview] = useState(movie.overview || '');
  const [releaseDate, setReleaseDate] = useState(movie.release_date ? movie.release_date.split('T')[0] : '');
  const [runtimeMinutes, setRuntimeMinutes] = useState(movie.runtime_minutes ? String(movie.runtime_minutes) : '120');
  const [originalLanguage, setOriginalLanguage] = useState(movie.original_language || 'en');
  const [ageRating, setAgeRating] = useState(movie.age_rating || 'PG-13');
  const [director, setDirector] = useState(movie.director || '');

  // Images state
  const [posterUrl, setPosterUrl] = useState('');
  const [backdropUrl, setBackdropUrl] = useState('');

  // Classification state
  const [selectedGenreIds, setSelectedGenreIds] = useState<number[]>(
    movie.genres?.map((g) => g.id) || []
  );
  const [isFeatured, setIsFeatured] = useState(movie.is_featured || false);
  const [isPremium, setIsPremium] = useState(movie.is_premium || false);

  // Cast state
  const [castList, setCastList] = useState<Array<{ name: string; characterName: string; order: number }>>(
    movie.cast?.map((c, i) => ({
      name: c.name,
      characterName: c.character_name || '',
      order: c.cast_order !== undefined ? c.cast_order : i,
    })) || []
  );

  // External IDs
  const tmdbId = movie.external_id ? String(movie.external_id) : '';
  const [imdbId, setImdbId] = useState(movie.imdb_id || '');

  const handleFieldChange = (setter: any, val: any) => {
    setter(val);
    setHasChanges(true);
  };

  const toggleGenre = (id: number) => {
    setHasChanges(true);
    if (selectedGenreIds.includes(id)) {
      setSelectedGenreIds(selectedGenreIds.filter((g) => g !== id));
    } else {
      setSelectedGenreIds([...selectedGenreIds, id]);
    }
  };

  const addActor = () => {
    setCastList([...castList, { name: '', characterName: '', order: castList.length }]);
    setHasChanges(true);
  };

  const updateActor = (index: number, key: 'name' | 'characterName', val: string) => {
    const next = [...castList];
    next[index] = { ...next[index], [key]: val };
    setCastList(next);
    setHasChanges(true);
  };

  const removeActor = (index: number) => {
    setCastList(castList.filter((_, i) => i !== index));
    setHasChanges(true);
  };

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!title.trim()) errors.title = 'Title is required';
    if (runtimeMinutes && (isNaN(Number(runtimeMinutes)) || Number(runtimeMinutes) < 0)) {
      errors.runtimeMinutes = 'Runtime must be a valid positive number';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      setActiveSection('basic');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const payload: any = {
        title: title.trim(),
        originalTitle: originalTitle.trim() || undefined,
        overview: overview.trim() || undefined,
        releaseDate: releaseDate || undefined,
        runtimeMinutes: runtimeMinutes ? parseInt(runtimeMinutes, 10) : undefined,
        originalLanguage: originalLanguage.trim() || 'en',
        ageRating: ageRating.trim() || 'PG-13',
        director: director.trim() || undefined,
        imdbId: imdbId.trim() || undefined,
        isFeatured,
        isPremium,
        genreIds: selectedGenreIds,
        cast: castList.filter((c) => c.name.trim().length > 0),
      };

      await ApiClient.updateMovie(movie.id, payload);
      setHasChanges(false);
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save changes');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (hasChanges) {
      if (!confirm('You have unsaved changes. Are you sure you want to discard them?')) {
        return;
      }
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-white shadow-2xl border-l border-slate-200 flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Edit Movie: {movie.title}</h3>
            <p className="text-xs text-slate-500">Update metadata, classification, images, and cast.</p>
          </div>
          <button
            onClick={handleClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-white px-6 overflow-x-auto text-xs font-medium">
          <button
            onClick={() => setActiveSection('basic')}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 whitespace-nowrap transition ${
              activeSection === 'basic'
                ? 'border-purple-600 text-purple-700 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Film className="h-3.5 w-3.5" /> Basic Info
          </button>
          <button
            onClick={() => setActiveSection('images')}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 whitespace-nowrap transition ${
              activeSection === 'images'
                ? 'border-purple-600 text-purple-700 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Image className="h-3.5 w-3.5" /> Images
          </button>
          <button
            onClick={() => setActiveSection('classification')}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 whitespace-nowrap transition ${
              activeSection === 'classification'
                ? 'border-purple-600 text-purple-700 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Tag className="h-3.5 w-3.5" /> Classification
          </button>
          <button
            onClick={() => setActiveSection('cast')}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 whitespace-nowrap transition ${
              activeSection === 'cast'
                ? 'border-purple-600 text-purple-700 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="h-3.5 w-3.5" /> Cast & Crew ({castList.length})
          </button>
          <button
            onClick={() => setActiveSection('external')}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 whitespace-nowrap transition ${
              activeSection === 'external'
                ? 'border-purple-600 text-purple-700 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Globe className="h-3.5 w-3.5" /> External IDs
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {/* Section 1: Basic Information */}
          {activeSection === 'basic' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700">Movie Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => handleFieldChange(setTitle, e.target.value)}
                  className={`mt-1 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none ${
                    fieldErrors.title ? 'border-rose-400 bg-rose-50' : 'border-slate-300 focus:border-purple-600'
                  }`}
                  placeholder="e.g. Inception"
                />
                {fieldErrors.title && <p className="mt-1 text-[11px] text-rose-600">{fieldErrors.title}</p>}
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Original Title</label>
                <input
                  type="text"
                  value={originalTitle}
                  onChange={(e) => handleFieldChange(setOriginalTitle, e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                  placeholder="Original language title"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Director</label>
                <input
                  type="text"
                  value={director}
                  onChange={(e) => handleFieldChange(setDirector, e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                  placeholder="e.g. Christopher Nolan"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Plot Overview</label>
                <textarea
                  rows={4}
                  value={overview}
                  onChange={(e) => handleFieldChange(setOverview, e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none leading-relaxed"
                  placeholder="Enter detailed movie synopsis..."
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Release Date</label>
                  <input
                    type="date"
                    value={releaseDate}
                    onChange={(e) => handleFieldChange(setReleaseDate, e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Runtime (Minutes)</label>
                  <input
                    type="number"
                    value={runtimeMinutes}
                    onChange={(e) => handleFieldChange(setRuntimeMinutes, e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Age Rating</label>
                  <select
                    value={ageRating}
                    onChange={(e) => handleFieldChange(setAgeRating, e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none bg-white"
                  >
                    <option value="G">G</option>
                    <option value="PG">PG</option>
                    <option value="PG-13">PG-13</option>
                    <option value="R">R</option>
                    <option value="NC-17">NC-17</option>
                    <option value="TV-MA">TV-MA</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Original Language (ISO 639-1)</label>
                <input
                  type="text"
                  maxLength={5}
                  value={originalLanguage}
                  onChange={(e) => handleFieldChange(setOriginalLanguage, e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                  placeholder="en"
                />
              </div>
            </div>
          )}

          {/* Section 2: Images */}
          {activeSection === 'images' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <label className="text-xs font-semibold text-slate-700">Poster Image</label>
                <input
                  type="text"
                  value={posterUrl}
                  onChange={(e) => handleFieldChange(setPosterUrl, e.target.value)}
                  placeholder="https://image.tmdb.org/t/p/w500/..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white focus:border-purple-600 focus:outline-none"
                />
                <p className="text-[11px] text-slate-500">
                  Recommended aspect ratio 2:3 (e.g. 1000x1500).
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <label className="text-xs font-semibold text-slate-700">Backdrop Banner</label>
                <input
                  type="text"
                  value={backdropUrl}
                  onChange={(e) => handleFieldChange(setBackdropUrl, e.target.value)}
                  placeholder="https://image.tmdb.org/t/p/original/..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white focus:border-purple-600 focus:outline-none"
                />
                <p className="text-[11px] text-slate-500">
                  Recommended aspect ratio 16:9 (e.g. 1920x1080).
                </p>
              </div>
            </div>
          )}

          {/* Section 3: Classification */}
          {activeSection === 'classification' && (
            <div className="space-y-5">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-2">
                  Select Genres (Multi-select)
                </label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_GENRES.map((g) => {
                    const isSelected = selectedGenreIds.includes(g.id);
                    return (
                      <button
                        type="button"
                        key={g.id}
                        onClick={() => toggleGenre(g.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition ${
                          isSelected
                            ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {g.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => handleFieldChange(setIsFeatured, e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                  />
                  <div>
                    <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      <Star className="h-3.5 w-3.5 text-amber-500 fill-current" />
                      Featured Title
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Promote to top Hero banner and Featured Rails on Android apps.
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPremium}
                    onChange={(e) => handleFieldChange(setIsPremium, e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                  />
                  <div>
                    <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
                      Premium Tier Only
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Requires an active paid subscription; free accounts will see a paywall.
                    </span>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* Section 4: Cast and Crew */}
          {activeSection === 'cast' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-slate-700">Cast Members</h4>
                  <p className="text-[11px] text-slate-500">Edit actor names and credited character roles.</p>
                </div>
                <button
                  type="button"
                  onClick={addActor}
                  className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Actor
                </button>
              </div>

              <div className="space-y-2">
                {castList.map((c, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-2 text-xs"
                  >
                    <span className="text-[11px] font-mono text-slate-400 w-5 text-center">
                      #{index + 1}
                    </span>
                    <input
                      type="text"
                      value={c.name}
                      onChange={(e) => updateActor(index, 'name', e.target.value)}
                      placeholder="Actor Name"
                      className="flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-purple-600 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={c.characterName}
                      onChange={(e) => updateActor(index, 'characterName', e.target.value)}
                      placeholder="Character Name"
                      className="flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-purple-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeActor(index)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {castList.length === 0 && (
                  <p className="text-xs text-slate-400 py-3 text-center">No cast members added yet.</p>
                )}
              </div>
            </div>
          )}

          {/* Section 5: External Metadata */}
          {activeSection === 'external' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700">TMDB ID</label>
                <input
                  type="text"
                  disabled
                  value={tmdbId}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-600"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  TMDB ID is immutable to preserve catalog deduplication.
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">IMDb ID</label>
                <input
                  type="text"
                  value={imdbId}
                  onChange={(e) => handleFieldChange(setImdbId, e.target.value)}
                  placeholder="e.g. tt1375666"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-3.5 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            {hasChanges ? (
              <span className="text-amber-600 font-medium">Unsaved changes</span>
            ) : (
              'All changes saved'
            )}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSubmitting || !hasChanges}
              className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700 disabled:opacity-50 transition"
            >
              <Save className="h-3.5 w-3.5" />
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
