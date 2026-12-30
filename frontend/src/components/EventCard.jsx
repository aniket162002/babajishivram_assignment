import { CalendarClock, Image as ImageIcon, Tag, Trash2, User } from 'lucide-react';
import { useState } from 'react';

export default function EventCard({ event, canDelete, onDelete }) {
  const [activeImage, setActiveImage] = useState(0);
  const media = event.media || [];
  const currentImg = media[activeImage]?.url;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        {currentImg ? (
          <img
            src={currentImg}
            alt={event.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center text-slate-400">
            <ImageIcon className="h-8 w-8" />
            <span className="mt-1 text-xs">No photos uploaded</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-sm ${
              event.status === 'PUBLISHED'
                ? 'bg-emerald-600 text-white'
                : event.status === 'SCHEDULED'
                  ? 'bg-amber-500 text-white'
                  : 'bg-red-600 text-white'
            }`}
          >
            {event.status === 'PUBLISHED'
              ? 'Published'
              : event.status === 'SCHEDULED'
                ? 'Scheduled'
                : 'Deleted'}
          </span>
        </div>

        {media.length > 1 && (
          <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-slate-900/70 px-2 py-1">
            {media.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveImage(idx)}
                className={`h-2 w-2 rounded-full transition ${
                  idx === activeImage ? 'bg-white scale-110' : 'bg-white/40 hover:bg-white/70'
                }`}
                aria-label={`View photo ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-brand-700">
          <Tag className="h-3.5 w-3.5" />
          <span>{event.category?.name || 'Uncategorized'}</span>
        </div>

        <h3 className="mt-1.5 text-lg font-semibold leading-snug text-slate-900">
          {event.title}
        </h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-600">
          {event.description}
        </p>

        <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-medium text-slate-700">{event.publishTime?.formatted}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-slate-400" />
              <span>{event.createdBy?.fullName || 'Unknown'}</span>
            </div>
            <span className="text-[11px] text-slate-400">
              {media.length} {media.length === 1 ? 'photo' : 'photos'}
            </span>
          </div>
        </div>

        {canDelete && (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => onDelete(event)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
