const express = require('express');
const prisma = require('../config/prisma');
const { buildCategoryTree, flattenCategoryTree } = require('../utils/categoryTree');

const router = express.Router();

/**
 * GET /api/categories
 * Public list of nested categories (both tree & flattened formats).
 */
router.get('/', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: {
            events: {
              where: { isDeleted: false },
            },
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

module.exports = router;
