const fs = require('fs');
const path = require('path');
const prisma = require('../src/config/prisma');

function sqlValue(val) {
  if (val === null || val === undefined) return 'NULL';
  if (val instanceof Date) return `'${val.toISOString()}'`;
  if (typeof val === 'boolean') return val ? '1' : '0';
  if (typeof val === 'number') return String(val);
  return `'${String(val).replace(/'/g, "''")}'`;
}

async function exportSql() {
  const outDir = path.join(__dirname, '..', '..', 'database');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }
  const outFile = path.join(outDir, 'event_portal_dump.sql');

  const [users, categories, events, media] = await Promise.all([
    prisma.user.findMany({ orderBy: { id: 'asc' } }),
    prisma.category.findMany({ orderBy: { id: 'asc' } }),
    prisma.event.findMany({ orderBy: { id: 'asc' } }),
    prisma.eventMedia.findMany({ orderBy: { id: 'asc' } }),
  ]);

  const lines = [
    '-- Event Management Portal SQL Dump',
    `-- Generated at ${new Date().toISOString()}`,
    '-- Note: Primary SQLite database file is located at backend/prisma/dev.db',
    '',
    '-- Users',
  ];

  for (const u of users) {
    lines.push(
      `INSERT INTO User (id, username, email, fullName, passwordHash, role, timezone, createdAt, updatedAt) VALUES (${[
        u.id,
        u.username,
        u.email,
        u.fullName,
        u.passwordHash,
        u.role,
        u.timezone,
        u.createdAt,
        u.updatedAt,
      ]
        .map(sqlValue)
        .join(', ')});`
    );
  }

  lines.push('', '-- Categories');
  for (const c of categories) {
    lines.push(
      `INSERT INTO Category (id, name, slug, description, parentId, createdAt, updatedAt) VALUES (${[
        c.id,
        c.name,
        c.slug,
        c.description,
        c.parentId,
        c.createdAt,
        c.updatedAt,
      ]
        .map(sqlValue)
        .join(', ')});`
    );
  }

  lines.push('', '-- Events');
  for (const e of events) {
    lines.push(
      `INSERT INTO Event (id, title, description, publishAt, categoryId, createdById, isDeleted, deletedAt, createdAt, updatedAt) VALUES (${[
        e.id,
        e.title,
        e.description,
        e.publishAt,
        e.categoryId,
        e.createdById,
        e.isDeleted,
        e.deletedAt,
        e.createdAt,
        e.updatedAt,
      ]
        .map(sqlValue)
        .join(', ')});`
    );
  }

  lines.push('', '-- EventMedia');
  for (const m of media) {
    lines.push(
      `INSERT INTO EventMedia (id, eventId, fileName, originalName, filePath, mimeType, sizeBytes, createdAt) VALUES (${[
        m.id,
        m.eventId,
        m.fileName,
        m.originalName,
        m.filePath,
        m.mimeType,
        m.sizeBytes,
        m.createdAt,
      ]
        .map(sqlValue)
        .join(', ')});`
    );
  }

  fs.writeFileSync(outFile, lines.join('\n') + '\n', 'utf8');
  console.log(`Exported SQL dump to ${outFile}`);
}

exportSql()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
