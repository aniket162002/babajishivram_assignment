import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe, PlusCircle, RefreshCw, Search } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import EventCard from '../components/EventCard';
import ConfirmModal from '../components/ConfirmModal';

export default function EventsPage() {
  const { user, timezone } = useAuth();
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [search, setSearch] = useState('');
  const [mineOnly, setMineOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data?.data?.flat || []);
    } catch {
      // ignore
    }
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { timezone };
      if (selectedCategory) params.categoryId = selectedCategory;
      if (search.trim()) params.search = search.trim();
      if (mineOnly) params.mine = 'true';

      const res = await api.get('/events', { params });
      setEvents(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, [timezone, selectedCategory, search, mineOnly]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/events/${deleteTarget.id}`);
      setDeleteTarget(null);
      loadEvents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete event.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {mineOnly ? 'My Events (Published & Scheduled)' : 'Published Events'}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
            <Globe className="h-4 w-4 text-brand-600" />
            Showing event timings in <strong className="text-slate-700">{timezone}</strong>
            {!mineOnly && ' · Future scheduled events stay hidden until publish time passes'}
          </p>
        </div>

        <Link
          to="/events/new"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <PlusCircle className="h-4 w-4" />
          Add Event
        </Link>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events by title or description..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand-500"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {'— '.repeat(cat.depth)}
              {cat.name}
            </option>
          ))}
        </select>

        <div className="flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMineOnly(false)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              !mineOnly ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            All Published
          </button>
          <button
            type="button"
            onClick={() => setMineOnly(true)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              mineOnly ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            My Events
          </button>
        </div>

        <button
          type="button"
          onClick={loadEvents}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-700">No events found</p>
          <p className="mt-1 text-sm text-slate-500">
            {mineOnly
              ? 'You have not created any events yet.'
              : 'Events scheduled for the future will appear automatically once their publish time passes.'}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <EventCard
              key={ev.id}
              event={ev}
              canDelete={user?.role === 'ADMIN' || ev.createdById === user?.id}
              onDelete={(target) => setDeleteTarget(target)}
            />
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Event?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? It will be moved to the trash and hidden from the event list.`}
        confirmLabel="Move to Trash"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
