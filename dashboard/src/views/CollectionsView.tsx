import React, { useEffect, useState } from 'react';
import { ApiClient } from '../api/client';
import { Collection, Movie } from '../types';
import { ui } from '../theme/theme';
import {
  LayoutGrid,
  Plus,
  CheckCircle2,
  AlertCircle,
  X,
  Edit3,
  Trash2,
  Film,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  Layers,
  Sparkles,
} from 'lucide-react';
import { CollectionsGridSkeleton } from '../components/common/Skeleton';

export const CollectionsView: React.FC = () => {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Create / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<Collection | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formIsFeatured, setFormIsFeatured] = useState(false);
  const [formDisplayOrder, setFormDisplayOrder] = useState<number>(0);
  const [formBackdropUrl, setFormBackdropUrl] = useState('');
  const [formPosterUrl, setFormPosterUrl] = useState('');

  // Delete Confirmation State
  const [deletingCollection, setDeletingCollection] = useState<Collection | null>(null);

  // Manage Movies Modal State
  const [managingCollection, setManagingCollection] = useState<Collection | null>(null);
  const [collectionMovies, setCollectionMovies] = useState<any[]>([]);
  const [loadingMovies, setLoadingMovies] = useState(false);
  const [availableMovies, setAvailableMovies] = useState<Movie[]>([]);
  const [selectedMovieToAdd, setSelectedMovieToAdd] = useState<string>('');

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

  const fetchAvailableMovies = async () => {
    try {
      const res = await ApiClient.listMovies({ page: 1 });
      setAvailableMovies(Array.isArray(res) ? res : (res as any)?.items || []);
    } catch (err) {
      console.error('Failed to load available movies for picker', err);
    }
  };

  useEffect(() => {
    fetchCollections();
    fetchAvailableMovies();
  }, []);

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingCollection(null);
    setFormTitle('');
    setFormSlug('');
    setFormDescription('');
    setFormIsFeatured(false);
    setFormDisplayOrder(collections.length + 1);
    setFormBackdropUrl('');
    setFormPosterUrl('');
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (col: Collection) => {
    setEditingCollection(col);
    setFormTitle(col.title);
    setFormSlug(col.slug);
    setFormDescription(col.description || '');
    setFormIsFeatured(col.is_featured);
    setFormDisplayOrder(col.display_order ?? 0);
    setFormBackdropUrl(col.backdrop_url || '');
    setFormPosterUrl(col.poster_url || '');
    setIsModalOpen(true);
  };

  // Submit Create or Edit
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setError(null);

      const payload = {
        title: formTitle.trim(),
        slug: formSlug.trim().toLowerCase().replace(/\s+/g, '-'),
        description: formDescription.trim(),
        isFeatured: formIsFeatured,
        displayOrder: formDisplayOrder,
        backdropUrl: formBackdropUrl.trim() || undefined,
        posterUrl: formPosterUrl.trim() || undefined,
      };

      if (editingCollection) {
        await ApiClient.updateCollection(editingCollection.id, payload);
        setSuccess(`Collection "${formTitle}" updated successfully.`);
      } else {
        await ApiClient.createCollection(payload);
        setSuccess(`Collection "${formTitle}" created successfully.`);
      }

      setIsModalOpen(false);
      fetchCollections();
    } catch (err: any) {
      setError(err.message || 'Failed to save collection');
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Delete Collection
  const handleDelete = async () => {
    if (!deletingCollection) return;
    try {
      setActionLoading(true);
      setError(null);
      await ApiClient.deleteCollection(deletingCollection.id);
      setSuccess(`Collection "${deletingCollection.title}" deleted.`);
      setDeletingCollection(null);
      fetchCollections();
    } catch (err: any) {
      setError(err.message || 'Failed to delete collection');
    } finally {
      setActionLoading(false);
    }
  };

  // Open Manage Movies Modal
  const handleOpenManageMovies = async (col: Collection) => {
    setManagingCollection(col);
    setLoadingMovies(true);
    setSelectedMovieToAdd('');
    try {
      const res = await ApiClient.getCollection(col.id);
      setCollectionMovies(res?.movies || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load collection movies');
    } finally {
      setLoadingMovies(false);
    }
  };

  // Add Movie to Collection
  const handleAddMovie = async () => {
    if (!managingCollection || !selectedMovieToAdd) return;
    try {
      setActionLoading(true);
      setError(null);
      await ApiClient.addMovieToCollection(
        managingCollection.id,
        selectedMovieToAdd,
        collectionMovies.length + 1
      );
      // Refresh collection movies
      const res = await ApiClient.getCollection(managingCollection.id);
      setCollectionMovies(res?.movies || []);
      setSelectedMovieToAdd('');
      fetchCollections();
      setSuccess('Movie added to collection.');
    } catch (err: any) {
      setError(err.message || 'Failed to add movie');
    } finally {
      setActionLoading(false);
    }
  };

  // Remove Movie from Collection
  const handleRemoveMovie = async (movieId: string) => {
    if (!managingCollection) return;
    try {
      setActionLoading(true);
      setError(null);
      await ApiClient.removeMovieFromCollection(managingCollection.id, movieId);
      setCollectionMovies((prev) => prev.filter((m) => m.id !== movieId));
      fetchCollections();
    } catch (err: any) {
      setError(err.message || 'Failed to remove movie');
    } finally {
      setActionLoading(false);
    }
  };

  // Move Movie Up/Down in Sort Order
  const handleMoveMovie = async (index: number, direction: 'up' | 'down') => {
    if (!managingCollection) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= collectionMovies.length) return;

    const reordered = [...collectionMovies];
    const temp = reordered[index];
    reordered[index] = reordered[targetIndex];
    reordered[targetIndex] = temp;

    setCollectionMovies(reordered);

    try {
      const orders = reordered.map((m, idx) => ({ movieId: m.id, sortOrder: idx + 1 }));
      await ApiClient.reorderCollectionMovies(managingCollection.id, orders);
    } catch (err: any) {
      setError('Failed to persist new sort order');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Curated Collections</h1>
            <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700 border border-purple-200">
              {collections.length} Collections
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Build Disney+/Netflix-style franchises, thematic shelves, and featured rails for the mobile app.
          </p>
        </div>

        <button onClick={handleOpenCreate} className={ui.btnPrimary}>
          <Plus className="h-4 w-4" />
          Create Collection
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {success && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess(null)} className="text-emerald-500 hover:text-emerald-700">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Grid of Collections */}
      {loading ? (
        <CollectionsGridSkeleton count={6} />
      ) : collections.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center bg-white shadow-2xs">
          <LayoutGrid className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-800">No collections created yet</p>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Organize titles into franchise groups like "Christopher Nolan Universe" or "Sci-Fi Epics".
          </p>
          <button onClick={handleOpenCreate} className={`${ui.btnPrimary} mt-4`}>
            <Plus className="h-4 w-4" />
            Create First Collection
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {collections.map((col) => {
            // Determine preview images (backdrop, poster, or movie poster collage)
            const bannerUrl = col.backdrop_url || col.poster_url;
            const previewPosters = col.preview_movies || [];

            return (
              <div
                key={col.id}
                className="group bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200 flex flex-col justify-between"
              >
                {/* Visual Header / Banner Section */}
                <div className="relative h-44 bg-slate-900 overflow-hidden">
                  {bannerUrl ? (
                    <img
                      src={bannerUrl}
                      alt={col.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : previewPosters.length > 0 ? (
                    <div className="w-full h-full grid grid-cols-4 gap-0.5 opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500">
                      {previewPosters.map((m, idx) => (
                        <div key={idx} className="relative h-full bg-slate-800 overflow-hidden">
                          {m.posterUrl ? (
                            <img src={m.posterUrl} alt={m.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-slate-800 text-slate-500">
                              <Film className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-linear-to-br from-slate-900 to-purple-950 text-slate-400">
                      <Layers className="h-10 w-10 text-purple-400/60 mb-1" />
                      <span className="text-[11px] font-medium text-slate-400">No Image Configured</span>
                    </div>
                  )}

                  {/* Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent" />

                  {/* Badges on Top */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <span className="rounded-full bg-slate-900/80 backdrop-blur-md px-2.5 py-1 text-[11px] font-medium text-white border border-white/10 flex items-center gap-1.5 shadow-sm">
                      <Film className="h-3 w-3 text-purple-400" />
                      {col.movie_count ?? previewPosters.length} Titles
                    </span>

                    <div className="flex items-center gap-1.5">
                      {col.is_featured && (
                        <span className="rounded-full bg-amber-500/90 backdrop-blur-md px-2.5 py-1 text-[10px] font-bold text-slate-950 flex items-center gap-1 shadow-sm">
                          <Sparkles className="h-3 w-3" />
                          Featured
                        </span>
                      )}
                      <span className="rounded-full bg-black/50 backdrop-blur-md px-2 py-1 text-[10px] font-mono text-slate-300 border border-white/10">
                        #{col.display_order ?? 0}
                      </span>
                    </div>
                  </div>

                  {/* Title overlayed at bottom of banner */}
                  <div className="absolute bottom-3 left-4 right-4">
                    <h3 className="text-base font-bold text-white tracking-tight drop-shadow-md truncate">
                      {col.title}
                    </h3>
                    <p className="text-[11px] text-slate-300 font-mono truncate">
                      /api/v1/collections/{col.slug}
                    </p>
                  </div>
                </div>

                {/* Content Section */}
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {col.description || 'No description provided for this collection.'}
                  </p>

                  {/* Quick Preview Thumbnails Bar */}
                  {previewPosters.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-100">
                      <div className="text-[11px] font-medium text-slate-500 mb-1.5 flex items-center justify-between">
                        <span>Included Titles</span>
                        <span className="text-[10px] text-purple-600 font-semibold cursor-pointer hover:underline" onClick={() => handleOpenManageMovies(col)}>
                          View All ({col.movie_count})
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {previewPosters.map((m, i) => (
                          <div
                            key={i}
                            title={m.title}
                            className="w-9 h-13 rounded-md bg-slate-100 overflow-hidden border border-slate-200 shrink-0 shadow-2xs"
                          >
                            {m.posterUrl ? (
                              <img src={m.posterUrl} alt={m.title} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[9px] text-slate-400">
                                <Film className="h-3 w-3" />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Toolbar */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => handleOpenManageMovies(col)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-100 hover:bg-purple-50 hover:text-purple-700 hover:border-purple-200 border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      <Film className="h-3.5 w-3.5" />
                      Manage Movies
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEdit(col)}
                        title="Edit collection"
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>

                      <button
                        onClick={() => setDeletingCollection(col)}
                        title="Delete collection"
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-slate-400 hover:text-rose-600 hover:border-rose-200 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className={ui.overlay}>
          <div className={`${ui.modal} max-w-xl`}>
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {editingCollection ? 'Edit Collection' : 'Create New Collection'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Configure franchise titles, cover banners, and featured order.
                </p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className={ui.btnIcon}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={ui.label}>Collection Title *</label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => {
                      setFormTitle(e.target.value);
                      if (!editingCollection && !formSlug) {
                        setFormSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                      }
                    }}
                    placeholder="e.g. Christopher Nolan Universe"
                    className={ui.input}
                  />
                </div>

                <div>
                  <label className={ui.label}>URL Slug *</label>
                  <input
                    type="text"
                    required
                    value={formSlug}
                    onChange={(e) => setFormSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                    placeholder="christopher-nolan-universe"
                    className={ui.input}
                  />
                </div>
              </div>

              <div>
                <label className={ui.label}>Description</label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="The definitive filmography of visionary auteur Christopher Nolan..."
                  className={ui.input}
                />
              </div>

              {/* Image Configuration */}
              <div className="space-y-3 p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <ImageIcon className="h-4 w-4 text-purple-600" />
                  <span>Visual Artwork & Cover Banners</span>
                </div>

                <div>
                  <label className="text-[11px] font-medium text-slate-600">Backdrop / Landscape Banner URL</label>
                  <input
                    type="url"
                    value={formBackdropUrl}
                    onChange={(e) => setFormBackdropUrl(e.target.value)}
                    placeholder="https://image.tmdb.org/t/p/original/xJHokMbljvjADYdit5fK5VQsXEG.jpg"
                    className={ui.input}
                  />
                </div>

                <div>
                  <label className="text-[11px] font-medium text-slate-600">Poster / Portrait Cover URL</label>
                  <input
                    type="url"
                    value={formPosterUrl}
                    onChange={(e) => setFormPosterUrl(e.target.value)}
                    placeholder="https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg"
                    className={ui.input}
                  />
                </div>

                {/* Live Preview */}
                {(formBackdropUrl || formPosterUrl) && (
                  <div className="pt-2">
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">Artwork Preview</span>
                    <div className="mt-1 flex gap-3">
                      {formBackdropUrl && (
                        <div className="w-36 h-20 rounded-lg overflow-hidden border border-slate-300 bg-slate-900 shadow-2xs">
                          <img src={formBackdropUrl} alt="Backdrop Preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                      {formPosterUrl && (
                        <div className="w-14 h-20 rounded-lg overflow-hidden border border-slate-300 bg-slate-900 shadow-2xs">
                          <img src={formPosterUrl} alt="Poster Preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Display Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className={ui.label}>Display Order</label>
                  <input
                    type="number"
                    min="0"
                    value={formDisplayOrder}
                    onChange={(e) => setFormDisplayOrder(parseInt(e.target.value, 10) || 0)}
                    className={ui.input}
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">Lower numbers appear first on client rails.</p>
                </div>

                <div className="flex flex-col justify-center">
                  <label className="flex items-center gap-2 cursor-pointer pt-4">
                    <input
                      type="checkbox"
                      checked={formIsFeatured}
                      onChange={(e) => setFormIsFeatured(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                    />
                    <span className="text-xs font-semibold text-slate-800">
                      Feature Prominently on Home Screen
                    </span>
                  </label>
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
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
                  {actionLoading ? 'Saving...' : editingCollection ? 'Update Collection' : 'Create Collection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingCollection && (
        <div className={ui.overlay}>
          <div className={`${ui.modal} max-w-md p-6 text-center`}>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 mb-4">
              <Trash2 className="h-6 w-6 text-rose-600" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              Delete Collection?
            </h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Are you sure you want to delete <strong className="text-slate-800">"{deletingCollection.title}"</strong>? 
              This will remove the collection and its rail associations. The movies themselves will not be deleted.
            </p>

            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeletingCollection(null)}
                className={ui.btnSecondary}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={actionLoading}
                className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-rose-700 transition-colors"
              >
                {actionLoading ? 'Deleting...' : 'Yes, Delete Collection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANAGE MOVIES DRAWER / MODAL */}
      {managingCollection && (
        <div className={ui.overlay}>
          <div className={`${ui.modal} max-w-2xl max-h-[85vh] flex flex-col`}>
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Manage Collection: {managingCollection.title}
                  </h3>
                  <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700 border border-purple-200">
                    {collectionMovies.length} Titles
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Add, reorder, or remove movies included in this collection.
                </p>
              </div>
              <button onClick={() => setManagingCollection(null)} className={ui.btnIcon}>
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 flex-1 overflow-y-auto space-y-5">
              {/* Add Movie Section */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <Plus className="h-3.5 w-3.5 text-purple-600" />
                  Add Title to Collection
                </span>

                <div className="flex gap-2">
                  <select
                    value={selectedMovieToAdd}
                    onChange={(e) => setSelectedMovieToAdd(e.target.value)}
                    className={`${ui.input} flex-1 text-xs`}
                  >
                    <option value="">-- Select a movie from catalog --</option>
                    {availableMovies
                      .filter((m) => !collectionMovies.some((cm) => cm.id === m.id))
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title} ({m.release_date?.split('-')[0] || 'N/A'}) — Dir: {m.director || 'Unknown'}
                        </option>
                      ))}
                  </select>

                  <button
                    onClick={handleAddMovie}
                    disabled={!selectedMovieToAdd || actionLoading}
                    className={`${ui.btnPrimary} shrink-0`}
                  >
                    <Plus className="h-4 w-4" />
                    Attach
                  </button>
                </div>
              </div>

              {/* Movie List in Collection */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-700">Titles in Collection (Ordered)</span>

                {loadingMovies ? (
                  <div className="text-center py-8 text-xs text-slate-400">Loading collection movies...</div>
                ) : collectionMovies.length === 0 ? (
                  <div className="text-center py-8 border border-dashed border-slate-200 rounded-xl bg-white text-xs text-slate-400">
                    No movies attached yet. Use the selector above to add titles.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white overflow-hidden shadow-2xs">
                    {collectionMovies.map((movie, idx) => (
                      <div
                        key={movie.id}
                        className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {/* Order Number Badge */}
                          <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 font-mono text-[11px] flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>

                          {/* Movie Poster Thumbnail */}
                          <div className="w-9 h-13 rounded-md bg-slate-900 overflow-hidden shrink-0 border border-slate-200">
                            {movie.poster_url ? (
                              <img src={movie.poster_url} alt={movie.title} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-500">
                                <Film className="h-4 w-4" />
                              </div>
                            )}
                          </div>

                          {/* Movie Metadata */}
                          <div className="min-w-0">
                            <h4 className="text-xs font-semibold text-slate-900 truncate">
                              {movie.title}
                            </h4>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                              <span>{movie.release_date?.split('-')[0] || 'N/A'}</span>
                              <span>•</span>
                              <span>Dir: {movie.director || 'N/A'}</span>
                              <span>•</span>
                              <span className="text-amber-600 font-semibold">⭐ {movie.rating || 'N/A'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Reorder and Remove Actions */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => handleMoveMovie(idx, 'up')}
                            disabled={idx === 0}
                            title="Move Up"
                            className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleMoveMovie(idx, 'down')}
                            disabled={idx === collectionMovies.length - 1}
                            title="Move Down"
                            className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleRemoveMovie(movie.id)}
                            title="Remove from collection"
                            className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 ml-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end gap-2 p-4 border-t border-slate-100 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setManagingCollection(null)}
                className={ui.btnPrimary}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
