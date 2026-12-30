import { ChevronDown, ChevronRight, Folder, FolderOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

export default function CategoryTreeItem({ node, onAddChild, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children && node.children.length > 0;

  return (
    <div className="select-none">
      <div className="group flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm transition hover:border-brand-200">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className={`rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 ${
              hasChildren ? 'visible' : 'invisible'
            }`}
            aria-label={expanded ? 'Collapse' : 'Expand'}
          >
            {expanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>

          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            {hasChildren && expanded ? (
              <FolderOpen className="h-4 w-4" />
            ) : (
              <Folder className="h-4 w-4" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-slate-900">{node.name}</p>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {node._count?.events ?? 0} events
              </span>
            </div>
            {node.description && (
              <p className="text-xs text-slate-500">{node.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onAddChild(node)}
            className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-medium text-brand-700 transition hover:bg-brand-100"
          >
            <Plus className="h-3.5 w-3.5" />
            Subcategory
          </button>
          <button
            type="button"
            onClick={() => onEdit(node)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            title="Edit category"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(node)}
            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
            title="Delete category"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {hasChildren && expanded && (
        <div className="ml-7 mt-2 space-y-2 border-l-2 border-slate-200 pl-4">
          {node.children.map((child) => (
            <CategoryTreeItem
              key={child.id}
              node={child}
              onAddChild={onAddChild}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
