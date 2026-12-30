import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, FolderPlus, FolderTree } from 'lucide-react';
import api from '../api/client';
import CategoryTreeItem from '../components/CategoryTreeItem';
import ConfirmModal from '../components/ConfirmModal';

export default function AdminCategoriesPage() {
  const [tree, setTree] = useState([]);
  const [flat, setFlat] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/categories');
      setTree(res.data?.data?.tree || []);
      setFlat(res.data?.data?.flat || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setParentId('');
    setError('');
  };

  const handleAddChild = (parentNode) => {
    setEditingId(null);
    setName('');
    setDescription('');
    setParentId(String(parentNode.id));
    setError('');
    setFeedback('');
  };

  const handleEdit = (node) => {
    setEditingId(node.id);
    setName(node.name);
    setDescription(node.description || '');
    setParentId(node.parentId ? String(node.parentId) : '');
    setError('');
    setFeedback('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        parentId: parentId ? Number(parentId) : null,
      };
      if (editingId) {
        await api.put(`/admin/categories/${editingId}`, payload);
        setFeedback('Category updated successfully.');
      } else {
        await api.post('/admin/categories', payload);
        setFeedback('Category added successfully.');
      }
      resetForm();
      loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setFeedback('');
    try {
      await api.delete(`/admin/categories/${deleteTarget.id}`);
      setFeedback(`Deleted category "${deleteTarget.name}".`);
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete category.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <FolderTree className="h-6 w-6 text-brand-600" />
          Nested Categories Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Create root categories or nest subcategories inside any existing category.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Form Card */}
        <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <FolderPlus className="h-5 w-5 text-brand-600" />
            {editingId ? 'Edit Category' : 'Add New Category'}
          </h2>

          {error && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {feedback && (
            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {feedback}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Category Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Customs & Compliance"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Parent Category (Optional for Nesting)
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
              >
                <option value="">None (Root / Top-Level Category)</option>
                {flat
                  .filter((c) => c.id !== editingId)
                  .map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {'— '.repeat(cat.depth)}
                      {cat.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional short description..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Update Category' : 'Add Category'}
              </button>
              {(editingId || parentId) && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Clear
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Tree View */}
        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Category Hierarchy ({flat.length} total)
            </h2>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-16 animate-pulse rounded-xl bg-slate-200/70" />
              ))}
            </div>
          ) : tree.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No categories yet. Add your first root category on the left.
            </div>
          ) : (
            <div className="space-y-3">
              {tree.map((node) => (
                <CategoryTreeItem
                  key={node.id}
                  node={node}
                  onAddChild={handleAddChild}
                  onEdit={handleEdit}
                  onDelete={(n) => setDeleteTarget(n)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Category?"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Any nested subcategories without events will also be removed.`}
        confirmLabel="Delete Category"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
