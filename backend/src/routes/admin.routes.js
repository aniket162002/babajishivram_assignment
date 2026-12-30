const express = require('express');
const fs = require('fs');
const path = require('path');
const prisma = require('../config/prisma');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { uploadsDir } = require('../middleware/upload');
const { normalizeTimeZone, serializeEvent } = require('../utils/timezone');
const {
  slugify,
  buildCategoryTree,
  flattenCategoryTree,
  getDescendantIds,
} = require('../utils/categoryTree');
const { createCategorySchema, updateCategorySchema } = require('../validators/schemas');

const router = express.Router();

// All admin routes require authentication + ADMIN role
router.use(authenticate, requireAdmin);

async function generateUniqueSlug(name, excludeId = null) {
  const base = slugify(name);
  let candidate = base;
  let counter = 1;

  while (true) {
    const existing = await prisma.category.findUnique({ where: { slug: candidate } });
    if (!existing || existing.id === excludeId) {
      return candidate;
    }
    counter += 1;
    candidate = `${base}-${counter}`;
  }
}

/**
 * GET /api/admin/stats
 */
router.get('/stats', async (_req, res, next) => {
  try {
    const now = new Date();
    const [totalEvents, publishedEvents, scheduledEvents, deletedEvents, totalCategories, totalUsers] =
      await Promise.all([
        prisma.event.count({ where: { isDeleted: false } }),
        prisma.event.count({ where: { isDeleted: false, publishAt: { lte: now } } }),
        prisma.event.count({ where: { isDeleted: false, publishAt: { gt: now } } }),
        prisma.event.count({ where: { isDeleted: true } }),
        prisma.category.count(),
        prisma.user.count(),
      ]);

    return res.json({
      success: true,
      data: {
        totalEvents,
        publishedEvents,
        scheduledEvents,
        deletedEvents,
        totalCategories,
        totalUsers,
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/admin/events
 * Query params:
 *  - status: all | published | unpublished | deleted
 *  - timezone: IANA timezone string
 *  - categoryId: optional filter (includes nested children)
 *  - search: optional keyword
 */
router.get('/events', async (req, res, next) => {
  try {
    const now = new Date();
    const timeZone = normalizeTimeZone(
      req.query.timezone || req.headers['x-timezone'] || req.user.timezone || 'UTC',
      'UTC'
    );
    const status = String(req.query.status || 'all').toLowerCase();
    const { categoryId, search } = req.query;

    const where = {};

    if (status === 'published') {
      where.isDeleted = false;
      where.publishAt = { lte: now };
    } else if (status === 'unpublished' || status === 'scheduled') {
      where.isDeleted = false;
      where.publishAt = { gt: now };
    } else if (status === 'deleted') {
      where.isDeleted = true;
    } else {
      where.isDeleted = false;
    }

    if (categoryId) {
      const catId = Number(categoryId);
      if (!Number.isNaN(catId) && catId > 0) {
        const allCats = await prisma.category.findMany({ select: { id: true, parentId: true } });
        where.categoryId = { in: getDescendantIds(allCats, catId) };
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
        status,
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
 * DELETE /api/admin/events/:id?type=temporary|permanent
 */
router.delete('/events/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid event ID.' });
    }

    const deleteType = String(req.query.type || 'temporary').toLowerCase();
    const event = await prisma.event.findUnique({
      where: { id },
      include: { media: true },
    });

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (deleteType === 'permanent') {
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
        message: 'Event permanently deleted from database.',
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
      message: 'Event temporarily deleted (moved to trash).',
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/admin/events/:id/restore
 */
router.patch('/events/:id/restore', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid event ID.' });
    }

    const updated = await prisma.event.update({
      where: { id },
      data: {
        isDeleted: false,
        deletedAt: null,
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

    const timeZone = normalizeTimeZone(req.headers['x-timezone'] || req.user.timezone || 'UTC', 'UTC');
    return res.json({
      success: true,
      message: 'Event restored successfully.',
      data: serializeEvent(updated, timeZone),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/admin/categories
 */
router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: {
            events: true,
            children: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    const tree = buildCategoryTree(categories);
    const flat = flattenCategoryTree(tree);

    return res.json({
      success: true,
      data: {
        tree,
        flat,
        total: categories.length,
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/admin/categories
 */
router.post('/categories', async (req, res, next) => {
  try {
    const parsed = createCategorySchema.parse(req.body);

    if (parsed.parentId) {
      const parent = await prisma.category.findUnique({ where: { id: parsed.parentId } });
      if (!parent) {
        return res.status(400).json({
          success: false,
          message: 'Parent category does not exist.',
        });
      }
    }

    const slug = await generateUniqueSlug(parsed.name);
    const category = await prisma.category.create({
      data: {
        name: parsed.name,
        slug,
        description: parsed.description || null,
        parentId: parsed.parentId || null,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      data: category,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PUT /api/admin/categories/:id
 */
router.put('/categories/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    const parsed = updateCategorySchema.parse(req.body);

    if (parsed.parentId !== undefined && parsed.parentId !== null) {
      if (parsed.parentId === id) {
        return res.status(400).json({
          success: false,
          message: 'A category cannot be its own parent.',
        });
      }
      const allCats = await prisma.category.findMany({ select: { id: true, parentId: true } });
      const descendants = getDescendantIds(allCats, id);
      if (descendants.includes(parsed.parentId)) {
        return res.status(400).json({
          success: false,
          message: 'Cannot move a category inside its own subcategory.',
        });
      }
    }

    const updateData = {};
    if (parsed.name !== undefined) {
      updateData.name = parsed.name;
      updateData.slug = await generateUniqueSlug(parsed.name, id);
    }
    if (parsed.description !== undefined) {
      updateData.description = parsed.description;
    }
    if (parsed.parentId !== undefined) {
      updateData.parentId = parsed.parentId;
    }

    const updated = await prisma.category.update({
      where: { id },
      data: updateData,
    });

    return res.json({
      success: true,
      message: 'Category updated successfully.',
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/admin/categories/:id
 */
router.delete('/categories/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    const allCats = await prisma.category.findMany({ select: { id: true, parentId: true } });
    const idsToDelete = getDescendantIds(allCats, id);

    const linkedEventsCount = await prisma.event.count({
      where: { categoryId: { in: idsToDelete } },
    });

    if (linkedEventsCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete this category because ${linkedEventsCount} event(s) are assigned to it or its subcategories.`,
      });
    }

    await prisma.category.delete({ where: { id } });

    return res.json({
      success: true,
      message: 'Category deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
