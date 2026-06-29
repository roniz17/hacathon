import type { OrgPerson, TreeNode } from '../types';

export function buildTree(data: OrgPerson[]): TreeNode {
  const nodeMap = new Map<string, TreeNode>();

  for (const person of data) {
    nodeMap.set(person['Org ID'], {
      id: person['Org ID'],
      person,
      children: [],
      parentId: person['Manager Org ID'] || null,
    });
  }

  let root: TreeNode | null = null;

  for (const node of nodeMap.values()) {
    if (node.parentId && nodeMap.has(node.parentId)) {
      nodeMap.get(node.parentId)!.children.push(node);
    } else if (!node.parentId) {
      root = node;
    }
  }

  // Sort children by Org Level then Org ID for consistent order
  function sortChildren(node: TreeNode) {
    node.children.sort((a, b) => {
      const levelDiff =
        parseInt(a.person['Org Level']) - parseInt(b.person['Org Level']);
      if (levelDiff !== 0) return levelDiff;
      return a.id.localeCompare(b.id);
    });
    for (const child of node.children) sortChildren(child);
  }

  if (!root) throw new Error('No root node found in data');
  sortChildren(root);
  return root;
}

export function findNode(tree: TreeNode, id: string): TreeNode | null {
  if (tree.id === id) return tree;
  for (const child of tree.children) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

export function getAncestorIds(nodeId: string, tree: TreeNode): string[] {
  const path: string[] = [];
  function find(
    node: TreeNode,
    target: string,
    currentPath: string[]
  ): boolean {
    if (node.id === target) {
      path.push(...currentPath);
      return true;
    }
    for (const child of node.children) {
      if (find(child, target, [...currentPath, node.id])) return true;
    }
    return false;
  }
  find(tree, nodeId, []);
  return path;
}

export function countDirectReports(node: TreeNode): number {
  return node.children.length;
}

export function countAllDescendants(node: TreeNode): number {
  let count = 0;
  for (const child of node.children) {
    count += 1 + countAllDescendants(child);
  }
  return count;
}
