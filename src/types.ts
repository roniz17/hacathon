export interface OrgPerson {
  'Item Name': string;
  'Subitems': string;
  'Org ID': string;
  'Org Level': string;
  'Entity Type': string;
  'First Name': string;
  'Last Name': string;
  Email: string;
  'Job Title': string;
  Division: string;
  Unit: string;
  Domain: string;
  Team: string;
  'Manager Org ID': string;
  'Manager Email': string;
  Status: string;
  Notes: string;
}

export interface TreeNode {
  id: string;
  person: OrgPerson;
  children: TreeNode[];
  parentId: string | null;
}

export interface PositionedNode {
  id: string;
  x: number;
  y: number;
  node: TreeNode;
}

export interface Edge {
  fromId: string;
  toId: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export interface LayoutResult {
  nodes: PositionedNode[];
  edges: Edge[];
  width: number;
  height: number;
}

export interface SearchResult {
  node: TreeNode;
  matchField: string;
  matchText: string;
}
