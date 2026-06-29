import type { TreeNode, PositionedNode, Edge, LayoutResult } from '../types';

export const NODE_WIDTH = 210;
export const NODE_HEIGHT = 82;
const H_GAP = 28;
const V_GAP = 72;

interface SubtreeResult {
  width: number;
  nodes: Array<{ id: string; relX: number; relY: number; node: TreeNode }>;
}

function layoutSubtree(
  node: TreeNode,
  expandedIds: Set<string>
): SubtreeResult {
  const isExpanded = expandedIds.has(node.id);
  const visibleChildren = isExpanded ? node.children : [];

  if (visibleChildren.length === 0) {
    return {
      width: NODE_WIDTH,
      nodes: [{ id: node.id, relX: 0, relY: 0, node }],
    };
  }

  const childResults = visibleChildren.map((c) =>
    layoutSubtree(c, expandedIds)
  );

  const totalChildWidth =
    childResults.reduce((s, r) => s + r.width, 0) +
    (childResults.length - 1) * H_GAP;

  const allNodes: SubtreeResult['nodes'] = [
    { id: node.id, relX: 0, relY: 0, node },
  ];

  let cursor = -totalChildWidth / 2;

  for (const cr of childResults) {
    const childCenterX = cursor + cr.width / 2;
    cursor += cr.width + H_GAP;

    for (const cn of cr.nodes) {
      allNodes.push({
        ...cn,
        relX: cn.relX + childCenterX,
        relY: cn.relY + NODE_HEIGHT + V_GAP,
      });
    }
  }

  return {
    width: Math.max(NODE_WIDTH, totalChildWidth),
    nodes: allNodes,
  };
}

export function computeLayout(
  root: TreeNode,
  expandedIds: Set<string>
): LayoutResult {
  const result = layoutSubtree(root, expandedIds);

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const n of result.nodes) {
    minX = Math.min(minX, n.relX - NODE_WIDTH / 2);
    maxX = Math.max(maxX, n.relX + NODE_WIDTH / 2);
    minY = Math.min(minY, n.relY);
    maxY = Math.max(maxY, n.relY + NODE_HEIGHT);
  }

  const padding = 60;
  const offsetX = -minX + padding;
  const offsetY = -minY + padding;

  const nodes: PositionedNode[] = result.nodes.map((n) => ({
    id: n.id,
    x: n.relX + offsetX,
    y: n.relY + offsetY,
    node: n.node,
  }));

  const posMap = new Map(nodes.map((n) => [n.id, n]));
  const edges: Edge[] = [];

  for (const n of nodes) {
    if (n.node.parentId && posMap.has(n.node.parentId)) {
      const parent = posMap.get(n.node.parentId)!;
      edges.push({
        fromId: parent.id,
        toId: n.id,
        fromX: parent.x,
        fromY: parent.y + NODE_HEIGHT,
        toX: n.x,
        toY: n.y,
      });
    }
  }

  return {
    nodes,
    edges,
    width: maxX - minX + padding * 2,
    height: maxY - minY + padding * 2,
  };
}
