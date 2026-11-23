import React, { useEffect, useState } from 'react';
import { ApiClient } from '../api/client';
import { Collection } from '../types';
import { ui } from '../theme/theme';
import { LayoutGrid, Plus, CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react';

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
      setSuccess(`Collection "${title}" created successfully.`);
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Collections</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Organize movies into featured rails and curated shelves.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className={ui.btnPrimary}
        >
          <Plus className="h-4 w-4" />
          New Collection
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Grid of collections */}
      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-purple-600" />
          <p className="mt-2 text-xs text-slate-500">Loading collections...</p>
        </div>
      ) : collections.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center bg-white shadow-2xs">
          <LayoutGrid className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-xs font-medium text-slate-600">No collections created yet</p>
          <p className="mt-1 text-xs text-slate-400">
            Create your first collection to curate movies on client home screens.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {collections.map((col) => (
            <div
              key={col.id}
              className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs hover:border-slate-300 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-slate-900 text-sm">{col.title}</h3>
                  {col.is_featured && (
                    <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
                      Featured
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 font-mono mb-2">/{col.slug}</p>
                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {col.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span>{col.movies?.length || 0} titles attached</span>
                <span>Active</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {isModalOpen && (
        <div className={ui.overlay}>
          <div className={ui.modal}>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-900">New Collection</h3>
              <button onClick={() => setIsModalOpen(false)} className={ui.btnIcon}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className={ui.label}>Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!slug) setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                  }}
                  placeholder="e.g. Action Blockbusters"
                  className={ui.input}
                />
              </div>

              <div>
                <label className={ui.label}>Slug (Unique URL identifier)</label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="action-blockbusters"
                  className={ui.input}
                />
              </div>

              <div>
                <label className={ui.label}>Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description for display..."
                  className={ui.input}
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="featured-cb"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                />
                <label htmlFor="featured-cb" className="text-xs font-medium text-slate-700">
                  Feature prominently on Home tab
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className={ui.btnSecondary}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className={ui.btnPrimary}
                >
                  {actionLoading ? 'Creating...' : 'Create Collection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
