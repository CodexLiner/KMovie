import React, { useEffect, useState } from 'react';
import { ApiClient } from '../api/client';
import { Collection } from '../types';
import { LayoutGrid, Plus, Sparkles, Film, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export const CollectionsView: React.FC = () => {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchCollections = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await ApiClient.listCollections();
      setCollections(res || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load collections');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCollections();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setError(null);
      await ApiClient.createCollection({
        title,
        slug: slug.toLowerCase().replace(/\s+/g, '-'),
        description,
        is_featured: isFeatured,
      });
      setSuccess(`Collection "${title}" created successfully!`);
      setIsModalOpen(false);
      setTitle('');
      setSlug('');
      setDescription('');
      setIsFeatured(false);
      fetchCollections();
    } catch (err: any) {
      setError(err.message || 'Failed to create collection');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-5 w-5 text-red-500" />
            <h2 className="text-xl font-bold text-white tracking-tight">Curated Shelves & Collections</h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Organize movies into featured rails, trending carousels, and themed categories for Android & Web clients.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-red-950/40 hover:from-red-500 hover:to-red-600 transition-all"
        >
          <Plus className="h-4 w-4" />
          New Collection
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">
          <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Grid of collections */}
      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-red-500" />
          <p className="mt-2 text-xs text-slate-400">Fetching curated collections...</p>
        </div>
      ) : collections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center">
          <LayoutGrid className="mx-auto h-12 w-12 text-slate-600" />
          <p className="mt-3 text-sm font-medium text-slate-400">No collections created yet.</p>
          <p className="mt-1 text-xs text-slate-500">Create your first rail (e.g. "Trending Now" or "Featured Hits").</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {collections.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-5 hover:border-slate-700 transition-all"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-500">/{c.slug}</span>
                  {c.is_featured && (
                    <span className="flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-400 border border-amber-500/20">
                      <Sparkles className="h-3 w-3" /> Featured Rail
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-base font-bold text-white">{c.title}</h3>
                <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                  {c.description || 'Curated movie playlist for subscribers.'}
                </p>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-800/60 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <Film className="h-3.5 w-3.5 text-slate-500" />
                  <span>{c.movie_count || (c.movies ? c.movies.length : 0)} Movies</span>
                </span>
                <span className="text-[11px] text-emerald-400 font-medium">Public Rail</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Create New Collection Rail</h3>
            <p className="mt-1 text-xs text-slate-400">
              Define a high-visibility shelf displayed on the Android OTT home feed.
            </p>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="text-xs text-slate-300 font-medium">Collection Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!slug) setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                  }}
                  placeholder="e.g. Action Blockbusters"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-xs text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-medium">URL Slug *</label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. action-blockbusters"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-xs text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-medium">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Shelf subtitle / tagline..."
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-xs text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="featured"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded border-slate-700 text-red-600 focus:ring-red-500"
                />
                <label htmlFor="featured" className="text-xs text-slate-300 cursor-pointer">
                  Feature on app home top banner rail
                </label>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-xl bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-500 transition-all shadow-md shadow-red-950/40"
                >
                  Create Shelf
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

