import type { Category } from "../../schemas/category-schema";

export type CategoryTreeNode = {
  readonly category: Category;
  readonly children: CategoryTreeNode[];
};

export type CategoryTreeRow = Readonly<{
  category: Category;
  depth: number;
  hasChildren: boolean;
}>;

export type CategorySearchResult = Readonly<{
  matchedIds: ReadonlySet<string>;
  visibleIds: ReadonlySet<string> | null;
  expandedIds: ReadonlySet<string>;
}>;

function createCategoryIndex(
  categories: readonly Category[],
): Map<string, Category> {
  const index = new Map<string, Category>();

  for (const category of categories) {
    if (index.has(category.id)) {
      throw new Error(
        `Duplicate category ID: ${category.id}`,
      );
    }

    index.set(category.id, category);
  }

  return index;
}

/**
 * Builds a hierarchy from a flat backend response.
 *
 * The backend's relative sibling order is preserved.
 * Parents do not need to appear before their children.
 *
 * Invalid references and cycles are rejected instead of
 * silently producing an incomplete tree.
 */
export function buildCategoryTree(
  categories: readonly Category[],
): CategoryTreeNode[] {
  const byId = new Map<string, CategoryTreeNode>();

  for (const category of categories) {
    if (byId.has(category.id)) {
      throw new Error(
        `Duplicate category ID: ${category.id}`,
      );
    }

    byId.set(category.id, {
      category,
      children: [],
    });
  }

  /*
   * Validate the complete parent graph before attaching nodes.
   *
   * State:
   * 1 = currently visiting
   * 2 = completely validated
   *
   * Iterative traversal avoids recursion-depth failures.
   */
  const state = new Map<string, 1 | 2>();

  for (const category of categories) {
    if (state.get(category.id) === 2) {
      continue;
    }

    const currentPath: string[] = [];

    let currentId: string | null = category.id;

    while (
      currentId !== null &&
      state.get(currentId) !== 2
    ) {
      if (state.get(currentId) === 1) {
        throw new Error(
          `Category cycle detected at: ${currentId}`,
        );
      }

      const currentNode = byId.get(currentId);

      if (!currentNode) {
        throw new Error(
          `Category parent not found: ${currentId}`,
        );
      }

      state.set(currentId, 1);

      currentPath.push(currentId);

      currentId = currentNode.category.parent_id;
    }

    for (const id of currentPath) {
      state.set(id, 2);
    }
  }

  const roots: CategoryTreeNode[] = [];

  for (const category of categories) {
    const node = byId.get(category.id)!;

    if (category.parent_id === null) {
      roots.push(node);
      continue;
    }

    const parent = byId.get(category.parent_id)!;

    parent.children.push(node);
  }

  return roots;
}

/**
 * Produces visible rows for a tree interface.
 *
 * This function is iterative and does not mutate the tree.
 */
export function flattenCategoryTree(
  roots: readonly CategoryTreeNode[],
  expandedIds: ReadonlySet<string>,
  visibleIds: ReadonlySet<string> | null = null,
): CategoryTreeRow[] {
  const rows: CategoryTreeRow[] = [];

  const stack: Array<{
    node: CategoryTreeNode;
    depth: number;
  }> = [];

  for (let index = roots.length - 1; index >= 0; index--) {
    stack.push({
      node: roots[index],
      depth: 0,
    });
  }

  while (stack.length > 0) {
    const current = stack.pop()!;

    const categoryId = current.node.category.id;

    if (
      visibleIds !== null &&
      !visibleIds.has(categoryId)
    ) {
      continue;
    }

    rows.push({
      category: current.node.category,
      depth: current.depth,
      hasChildren: current.node.children.length > 0,
    });

    if (!expandedIds.has(categoryId)) {
      continue;
    }

    for (
      let index = current.node.children.length - 1;
      index >= 0;
      index--
    ) {
      stack.push({
        node: current.node.children[index],
        depth: current.depth + 1,
      });
    }
  }

  return rows;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .toLocaleLowerCase("fa-IR")
    .trim();
}

/**
 * Local search that preserves the path to every match.
 *
 * Search normalization is only for matching.
 * It never modifies category names sent to the backend.
 */
export function searchCategoryTree(
  categories: readonly Category[],
  query: string,
): CategorySearchResult {
  const normalizedQuery = normalizeSearchText(query);

  if (!normalizedQuery) {
    return {
      matchedIds: new Set(),
      visibleIds: null,
      expandedIds: new Set(),
    };
  }

  const byId = createCategoryIndex(categories);

  const matchedIds = new Set<string>();

  const visibleIds = new Set<string>();

  const expandedIds = new Set<string>();

  for (const category of categories) {
    if (
      !normalizeSearchText(category.name).includes(
        normalizedQuery,
      )
    ) {
      continue;
    }

    matchedIds.add(category.id);

    const visited = new Set<string>();

    let currentId: string | null = category.id;

    while (
      currentId !== null &&
      !visited.has(currentId)
    ) {
      visited.add(currentId);

      visibleIds.add(currentId);

      const currentCategory = byId.get(currentId);

      if (!currentCategory) {
        break;
      }

      const parentId = currentCategory.parent_id;

      if (parentId !== null) {
        expandedIds.add(parentId);
      }

      currentId = parentId;
    }
  }

  return {
    matchedIds,
    visibleIds,
    expandedIds,
  };
}

/**
 * Checks whether a proposed parent is structurally valid.
 *
 * movingCategoryId === null means a new category is being
 * created.
 *
 * This does not attempt to verify product dependencies.
 * The backend remains authoritative for those rules.
 */
export function isEligibleCategoryParent(
  categories: readonly Category[],
  movingCategoryId: string | null,
  proposedParentId: string | null,
): boolean {
  const byId = new Map(
    categories.map((category) => [
      category.id,
      category,
    ]),
  );

  if (
    movingCategoryId !== null &&
    !byId.has(movingCategoryId)
  ) {
    return false;
  }

  if (proposedParentId === null) {
    return true;
  }

  const visited = new Set<string>();

  let currentId: string | null = proposedParentId;

  while (currentId !== null) {
    if (currentId === movingCategoryId) {
      return false;
    }

    if (visited.has(currentId)) {
      return false;
    }

    visited.add(currentId);

    const currentCategory = byId.get(currentId);

    if (!currentCategory) {
      return false;
    }

    currentId = currentCategory.parent_id;
  }

  return true;
}