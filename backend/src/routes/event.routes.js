const express = require('express');
const fs = require('fs');
const path = require('path');
const prisma = require('../config/prisma');
const { authenticate } = require('../middleware/auth');
const { uploadEventPhotos, uploadsDir } = require('../middleware/upload');
const { createEventSchema } = require('../validators/schemas');
const {
  normalizeTimeZone,
  parsePublishDateToUTC,
  serializeEvent,
} = require('../utils/timezone');
const { getDescendantIds } = require('../utils/categoryTree');

const router = express.Router();

function resolveRequestTimeZone(req) {
  const fromQuery = req.query.timezone;
  const fromHeader = req.headers['x-timezone'];
  const fromUser = req.user?.timezone;
  return normalizeTimeZone(fromQuery || fromHeader || fromUser || 'UTC', 'UTC');
}

/**
 * GET /api/events
 * List all PUBLISHED (publishAt <= now & not deleted) events formatted in user's timezone.
 * Supports optional ?timezone=, ?categoryId=, ?search=, ?mine=true
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const timeZone = resolveRequestTimeZone(req);
    const now = new Date();
    const { categoryId, search, mine } = req.query;

    const where = {
      isDeleted: false,
    };

    if (mine === 'true') {
      // Users viewing their own events can see both published & scheduled events they created
      where.createdById = req.user.id;
    } else {
      // Public events list MUST only show events whose publish time has passed
      where.publishAt = { lte: now };
    }

    if (categoryId) {
      const catId = Number(categoryId);
      if (!Number.isNaN(catId) && catId > 0) {
        const allCats = await prisma.category.findMany({ select: { id: true, parentId: true } });
        const ids = getDescendantIds(allCats, catId);
        where.categoryId = { in: ids };
      }
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { title: { contains: q } },
        { description: { contains: q } },
      ];
    }

    const events = await prisma.event.findMany({
      where,
      include: {
        category: true,
        createdBy: {
          select: {
            id: true,
            username: true,
            fullName: true,
            email: true,
            timezone: true,
            role: true,
          },
        },
        media: true,
      },
      orderBy: { publishAt: 'desc' },
    });

    return res.json({
      success: true,
      meta: {
        timeZone,
        serverTimeUtc: now.toISOString(),
        total: events.length,
      },
      data: events.map((ev) => serializeEvent(ev, timeZone)),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/events/:id
 */
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid event ID.' });
    }

    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        category: true,
        createdBy: {
          select: {
            id: true,
            username: true,
            fullName: true,
            email: true,
            timezone: true,
            role: true,
          },
        },
        media: true,
      },
    });

    if (!event || event.isDeleted) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const isPublished = new Date(event.publishAt).getTime() <= Date.now();
    const isOwnerOrAdmin = req.user.role === 'ADMIN' || event.createdById === req.user.id;
    if (!isPublished && !isOwnerOrAdmin) {
      return res.status(404).json({ success: false, message: 'Event is not published yet.' });
    }

    const timeZone = resolveRequestTimeZone(req);
    return res.json({
      success: true,
      data: serializeEvent(event, timeZone),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/events
 * Add an event with title, description, category, publish time/date (in user timezone), and multiple photos.
 */
router.post('/', authenticate, uploadEventPhotos.array('photos', 10), async (req, res, next) => {
  const uploadedFiles = req.files || [];

  const cleanupFiles = () => {
    for (const file of uploadedFiles) {
      const target = path.join(uploadsDir, file.filename);
      if (fs.existsSync(target)) {
        fs.unlink(target, () => {});
      }
    }
  };

  try {
    const parsed = createEventSchema.parse(req.body);

    const category = await prisma.category.findUnique({ where: { id: parsed.categoryId } });
    if (!category) {
      cleanupFiles();
      return res.status(400).json({
        success: false,
        message: 'Selected category does not exist.',
      });
    }

    const sourceTimeZone = normalizeTimeZone(
      parsed.timezone || req.headers['x-timezone'] || req.user.timezone || 'UTC',
      'UTC'
    );
    const publishAtUtc = parsePublishDateToUTC(parsed.publishAt, sourceTimeZone);

    if (!publishAtUtc) {
      cleanupFiles();
      return res.status(400).json({
        success: false,
        message: 'Invalid publish date/time format.',
      });
    }

    const created = await prisma.event.create({
      data: {
        title: parsed.title,
        description: parsed.description,
        categoryId: parsed.categoryId,
        createdById: req.user.id,
        publishAt: publishAtUtc,
        media: {
          create: uploadedFiles.map((file) => ({
            fileName: file.filename,
            originalName: file.originalname,
            filePath: `/uploads/${file.filename}`,
            mimeType: file.mimetype,
            sizeBytes: file.size,
          })),
        },
      },
      include: {
        category: true,
        createdBy: {
          select: {
            id: true,
            username: true,
            fullName: true,
            email: true,
            timezone: true,
            role: true,
          },
        },
        media: true,
      },
    });

    const serialized = serializeEvent(created, sourceTimeZone);
    return res.status(201).json({
      success: true,
      message: serialized.isPublished
        ? 'Event created and published immediately!'
        : `Event created and scheduled to publish on ${serialized.publishTime.formatted}.`,
      data: serialized,
    });
  } catch (err) {
    cleanupFiles();
    return next(err);
  }
});

/**
 * DELETE /api/events/:id
 * Soft-deletes an event (or permanent if ?permanent=true by Admin).
 */
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid event ID.' });
    }

    const event = await prisma.event.findUnique({
      where: { id },
      include: { media: true },
    });

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const isAdmin = req.user.role === 'ADMIN';
    if (!isAdmin && event.createdById !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete events you created.',
      });
    }

    const permanent = req.query.permanent === 'true';
    if (permanent && isAdmin) {
      // Remove uploaded files from disk (skip sample SVGs shared across seeds if needed)
      for (const m of event.media) {
        if (!m.fileName.startsWith('sample-')) {
          const target = path.join(uploadsDir, m.fileName);
          if (fs.existsSync(target)) {
            fs.unlink(target, () => {});
          }
        }
      }
      await prisma.event.delete({ where: { id } });
      return res.json({
        success: true,
        message: 'Event permanently deleted.',
      });
    }

    await prisma.event.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });

    return res.json({
      success: true,
      message: 'Event moved to trash (soft deleted).',
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
