import type { TreeNode } from '../types';
import { NODE_WIDTH, NODE_HEIGHT } from '../utils/layoutTree';

interface OrgNodeProps {
  node: TreeNode;
  isExpanded: boolean;
  isSelected: boolean;
  isHighlighted: boolean;
  isDimmed: boolean;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
}

const LEVEL_COLORS: Record<string, string> = {
  '1': '#D97706',
  '2': '#059669',
  '3': '#2563EB',
  '4': '#7C3AED',
  '5': '#DB2777',
  '6': '#64748B',
};

const LEVEL_BG: Record<string, string> = {
  '1': 'rgba(217,119,6,0.10)',
  '2': 'rgba(5,150,105,0.10)',
  '3': 'rgba(37,99,235,0.10)',
  '4': 'rgba(124,58,237,0.10)',
  '5': 'rgba(219,39,119,0.10)',
  '6': 'rgba(100,116,139,0.08)',
};

function getInitials(first: string, last: string): string {
  return `${first.charAt(0)}${last.charAt(0)}`;
}

export default function OrgNode({
  node,
  isExpanded,
  isSelected,
  isHighlighted,
  isDimmed,
  onToggle,
  onSelect,
}: OrgNodeProps) {
  const p = node.person;
  const level = p['Org Level'];
  const color = LEVEL_COLORS[level] || '#64748B';
  const bgTint = LEVEL_BG[level] || 'transparent';
  const hasChildren = node.children.length > 0;

  const classes = [
    'org-node',
    isSelected && 'org-node--selected',
    isHighlighted && 'org-node--highlighted',
    isDimmed && 'org-node--dimmed',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={classes}
      style={
        {
          width: NODE_WIDTH,
          height: NODE_HEIGHT,
          '--node-accent': color,
          '--node-bg-tint': bgTint,
        } as React.CSSProperties
      }
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
    >
      <div className="org-node__avatar" style={{ background: color }}>
        {getInitials(p['First Name'], p['Last Name'])}
      </div>
      <div className="org-node__info">
        <div className="org-node__name">
          {p['First Name']} {p['Last Name']}
        </div>
        <div className="org-node__title">{p['Job Title']}</div>
      </div>
      {hasChildren && (
        <button
          className={`org-node__expand ${isExpanded ? 'org-node__expand--open' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggle(node.id);
          }}
          aria-label={isExpanded ? 'סגור' : 'פתח'}
        >
          <span className="org-node__expand-count">{node.children.length}</span>
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            className="org-node__expand-icon"
          >
            <path
              d="M2.5 3.75L5 6.25L7.5 3.75"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
    </div>
  );
}

export { NODE_WIDTH, NODE_HEIGHT };
