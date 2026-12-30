/**
 * Validate whether a string is a supported IANA timezone identifier.
 */
function isValidTimeZone(tz) {
  if (!tz || typeof tz !== 'string') return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function normalizeTimeZone(tz, fallback = 'UTC') {
  return isValidTimeZone(tz) ? tz : fallback;
}

/**
 * Compute timezone offset in milliseconds for a given UTC instant and IANA timezone.
 */
function getTimeZoneOffsetMs(date, timeZone) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = dtf.formatToParts(date);
  const map = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }

  const hour = map.hour === '24' ? '00' : map.hour;
  const asUTC = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(hour),
    Number(map.minute),
    Number(map.second)
  );
  return asUTC - date.getTime();
}

/**
 * Parse a publishAt string into a UTC Date.
 * - If the string includes 'Z' or an explicit offset (+/-HH:MM), parse directly.
 * - If it is a naive local datetime (e.g. "2026-12-31T18:30"), interpret it in `sourceTimeZone`.
 */
function parsePublishDateToUTC(input, sourceTimeZone = 'UTC') {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  // Already has timezone info (Z or +05:30 / -04:00)
  if (/([zZ]|[+-]\d{2}:\d{2})$/.test(trimmed)) {
    const d = new Date(trimmed);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // Naive datetime: YYYY-MM-DDTHH:mm(:ss)?
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) {
    const d = new Date(trimmed);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const tz = normalizeTimeZone(sourceTimeZone, 'UTC');
  const [, year, month, day, hour, minute, second = '00'] = match;
  const utcGuess = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second))
  );

  // Two-pass adjustment handles DST transitions cleanly
  const offset1 = getTimeZoneOffsetMs(utcGuess, tz);
  const adjusted1 = new Date(utcGuess.getTime() - offset1);
  const offset2 = getTimeZoneOffsetMs(adjusted1, tz);
  return new Date(utcGuess.getTime() - offset2);
}

/**
 * Format a UTC Date into a human-readable string for the user's timezone.
 */
function formatDateInTimeZone(dateInput, timeZone = 'UTC') {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const tz = normalizeTimeZone(timeZone, 'UTC');

  const formatted = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZoneName: 'short',
  }).format(date);

  const isoLocalParts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);

  return {
    utc: date.toISOString(),
    timeZone: tz,
    formatted,
    localDateTime: isoLocalParts.replace(' ', 'T'),
  };
}

/**
 * Enrich an Event record with timezone-aware publish timing and computed status.
 */
function serializeEvent(event, timeZone = 'UTC') {
  const now = Date.now();
  const publishMs = new Date(event.publishAt).getTime();
  const isPublished = !event.isDeleted && publishMs <= now;

  return {
    id: event.id,
    title: event.title,
    description: event.description,
    categoryId: event.categoryId,
    category: event.category
      ? {
          id: event.category.id,
          name: event.category.name,
          slug: event.category.slug,
          parentId: event.category.parentId,
        }
      : undefined,
    createdById: event.createdById,
    createdBy: event.createdBy
      ? {
          id: event.createdBy.id,
          username: event.createdBy.username,
          fullName: event.createdBy.fullName,
          email: event.createdBy.email,
          timezone: event.createdBy.timezone,
          role: event.createdBy.role,
        }
      : undefined,
    media: (event.media || []).map((m) => ({
      id: m.id,
      fileName: m.fileName,
      originalName: m.originalName,
      url: m.filePath,
      mimeType: m.mimeType,
      sizeBytes: m.sizeBytes,
    })),
    publishAt: event.publishAt,
    publishTime: formatDateInTimeZone(event.publishAt, timeZone),
    status: event.isDeleted ? 'DELETED' : isPublished ? 'PUBLISHED' : 'SCHEDULED',
    isPublished,
    isDeleted: event.isDeleted,
    deletedAt: event.deletedAt,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

module.exports = {
  isValidTimeZone,
  normalizeTimeZone,
  parsePublishDateToUTC,
  formatDateInTimeZone,
  serializeEvent,
};
