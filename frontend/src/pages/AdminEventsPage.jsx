import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock3,
  FolderTree,
  Globe,
  Image as ImageIcon,
  RotateCcw,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import ConfirmModal from '../components/ConfirmModal';

const STATUS_TABS = [
  { key: 'all', label: 'All Active' },
  { key: 'published', label: 'Published' },
  { key: 'unpublished', label: 'Not Published / Waiting' },
  { key: 'deleted', label: 'Trash (Temp Deleted)' },
];

export default function AdminEventsPage() {
  const { timezone } = useAuth();
  const [status, setStatus] = useState('all');
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadMeta = useCallback(async () => {
    try {
      const [statsRes, catRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/categories'),
      ]);
      setStats(statsRes.data?.data || null);
      setCategories(catRes.data?.data?.flat || []);
    } catch {
      // ignore
    }
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { status, timezone };
      if (categoryId) params.categoryId = categoryId;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/admin/events', { params });
      setEvents(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin events.');
    } finally {
      setLoading(false);
    }
  }, [status, timezone, categoryId, search]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleDelete = async (type) => {
    if (!deleteTarget) return;
    setActionLoading(true);
    setFeedback('');
    try {
      const res = await api.delete(`/admin/events/${deleteTarget.id}`, { params: { type } });
      setFeedback(res.data?.message || 'Event deleted.');
      setDeleteTarget(null);
      await Promise.all([loadEvents(), loadMeta()]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete event.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRestore = async (ev) => {
    setFeedback('');
    try {
      const res = await api.patch(`/admin/events/${ev.id}/restore`);
      setFeedback(res.data?.message || 'Event restored.');
      await Promise.all([loadEvents(), loadMeta()]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to restore event.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Events Console</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
            <Globe className="h-4 w-4 text-brand-600" />
            Viewing all events, creator details &amp; media in{' '}
            <strong className="text-slate-700">{timezone}</strong>
          </p>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              Published
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{stats.publishedEvents}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              Not Published (Waiting)
              <Clock3 className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{stats.scheduledEvents}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              Trash (Soft Deleted)
              <Trash2 className="h-4 w-4 text-red-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{stats.deletedEvents}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              Categories
              <FolderTree className="h-4 w-4 text-brand-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{stats.totalCategories}</p>
          </div>
        </div>
      )}

      {/* Filter bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatus(tab.key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                status === tab.key
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="w-48 rounded-xl border border-slate-200 py-1.5 pl-9 pr-3 text-xs outline-none focus:border-brand-500"
            />
          </div>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-brand-500"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {'— '.repeat(cat.depth)}
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {feedback && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          {feedback}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Event &amp; Media</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">User Info</th>
                <th className="px-4 py-3">Publish Time ({timezone})</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    No events in this filter section.
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-semibold text-slate-900">{ev.title}</p>
                      <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-slate-500">
                        {ev.description}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {ev.media && ev.media.length > 0 ? (
                          ev.media.slice(0, 4).map((m) => (
                            <a
                              key={m.id}
                              href={m.url}
                              target="_blank"
                              rel="noreferrer"
                              title={m.originalName}
                              className="block h-10 w-14 overflow-hidden rounded-md border border-slate-200 bg-slate-100"
                            >
                              <img
                                src={m.url}
                                alt={m.originalName}
                                className="h-full w-full object-cover"
                              />
                            </a>
                          ))
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                            <ImageIcon className="h-3.5 w-3.5" /> No media
                          </span>
                        )}
                        {ev.media && ev.media.length > 4 && (
                          <span className="text-[11px] font-medium text-slate-500">
                            +{ev.media.length - 4} more
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top text-xs font-medium text-slate-700">
                      {ev.category?.name || '—'}
                    </td>

                    <td className="px-4 py-3.5 align-top text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        {ev.createdBy?.fullName}
                      </div>
                      <p className="text-slate-500">@{ev.createdBy?.username}</p>
                      <p className="text-slate-400">{ev.createdBy?.email}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        TZ: {ev.createdBy?.timezone}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top text-xs">
                      <div className="flex items-center gap-1.5 font-medium text-slate-800">
                        <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                        {ev.publishTime?.formatted}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        UTC: {ev.publishTime?.utc}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          ev.status === 'PUBLISHED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : ev.status === 'SCHEDULED'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {ev.status === 'PUBLISHED'
                          ? 'Published'
                          : ev.status === 'SCHEDULED'
                            ? 'Waiting Time'
                            : 'Temp Deleted'}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-top text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {ev.isDeleted && (
                          <button
                            type="button"
                            onClick={() => handleRestore(ev)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Restore
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ev)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation modal with Temporary vs Permanent delete options */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Confirm Event Deletion"
        message={
          deleteTarget?.isDeleted
            ? `"${deleteTarget?.title}" is already in trash. Permanently deleting it will remove the record and uploaded photos forever.`
            : `How would you like to delete "${deleteTarget?.title}"? You can temporarily move it to trash (reversible) or permanently remove it from the database.`
        }
        confirmLabel="Delete Permanently"
        confirmVariant="danger"
        secondaryLabel={deleteTarget?.isDeleted ? undefined : 'Temporary Delete (Trash)'}
        onSecondary={deleteTarget?.isDeleted ? undefined : () => handleDelete('temporary')}
        onConfirm={() => handleDelete('permanent')}
        onCancel={() => setDeleteTarget(null)}
        loading={actionLoading}
      />
    </div>
  );
}
