function slugify(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'category';
}

/**
 * Convert a flat list of categories into a nested tree with depth and full path labels.
 */
function buildCategoryTree(categories) {
  const map = new Map();
  const roots = [];

  for (const cat of categories) {
    map.set(cat.id, {
      ...cat,
      children: [],
    });
  }

  for (const cat of categories) {
    const node = map.get(cat.id);
    if (cat.parentId && map.has(cat.parentId)) {
      map.get(cat.parentId).children.push(node);
    } else {
      roots.push(node);
    }
  }

  const annotate = (nodes, depth = 0, ancestors = []) => {
    nodes.sort((a, b) => a.name.localeCompare(b.name));
    for (const node of nodes) {
      const pathArr = [...ancestors, node.name];
      node.depth = depth;
      node.fullPath = pathArr.join(' / ');
      annotate(node.children, depth + 1, pathArr);
    }
  };

  annotate(roots);
  return roots;
}

/**
 * Flatten a tree back into ordered rows (useful for indented dropdown selects).
 */
function flattenCategoryTree(tree, out = []) {
  for (const node of tree) {
    out.push({
      id: node.id,
      name: node.name,
      slug: node.slug,
      description: node.description,
      parentId: node.parentId,
      depth: node.depth,
      fullPath: node.fullPath,
      _count: node._count,
    });
    if (node.children && node.children.length > 0) {
      flattenCategoryTree(node.children, out);
    }
  }
  return out;
}

/**
 * Return all descendant IDs (including rootId) for a category from a flat list.
 */
function getDescendantIds(categories, rootId) {
  const childrenMap = new Map();
  for (const cat of categories) {
    const list = childrenMap.get(cat.parentId) || [];
    list.push(cat.id);
    childrenMap.set(cat.parentId, list);
  }

  const result = [];
  const stack = [Number(rootId)];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!result.includes(current)) {
      result.push(current);
      const kids = childrenMap.get(current) || [];
      for (const k of kids) stack.push(k);
    }
  }
  return result;
}

module.exports = {
  slugify,
  buildCategoryTree,
  flattenCategoryTree,
  getDescendantIds,
};
