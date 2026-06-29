import { useRef, useState, useCallback, useEffect, useLayoutEffect } from 'react';
import type { LayoutResult } from '../types';
import OrgNode from './OrgNode';
import { NODE_WIDTH, NODE_HEIGHT } from '../utils/layoutTree';

interface Transform {
  x: number;
  y: number;
  scale: number;
}

interface OrgCanvasProps {
  layout: LayoutResult;
  expandedIds: Set<string>;
  selectedId: string | null;
  highlightedIds: Set<string>;
  hasSearchQuery: boolean;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
  onUnselect?: () => void;
  focusNodeId: string | null;
  onFocusHandled: () => void;
}

export default function OrgCanvas({
  layout,
  expandedIds,
  selectedId,
  highlightedIds,
  hasSearchQuery,
  onToggle,
  onSelect,
  onUnselect,
  focusNodeId,
  onFocusHandled,
}: OrgCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState<Transform>({
    x: 0,
    y: 0,
    scale: 0.85,
  });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Fit to view on first load
  const hasInitialized = useRef(false);
  useEffect(() => {
    if (!hasInitialized.current && containerRef.current && layout.nodes.length > 0) {
      hasInitialized.current = true;
      fitToView(false);
    }
  }, [layout]);

  const prevLayoutRef = useRef(layout);
  const prevExpandedIdsRef = useRef<Set<string>>(new Set(expandedIds));

  // Anchor preservation logic to prevent coordinate shifts / jumps (runs before paint)
  useLayoutEffect(() => {
    const prevLayout = prevLayoutRef.current;
    prevLayoutRef.current = layout;

    const prevExpanded = prevExpandedIdsRef.current;
    prevExpandedIdsRef.current = new Set(expandedIds);

    if (!hasInitialized.current || prevLayout.nodes.length === 0 || layout.nodes.length === 0) {
      return;
    }

    // Identify which node was toggled (expanded/collapsed)
    let anchorId: string | null = null;
    for (const id of expandedIds) {
      if (!prevExpanded.has(id)) {
        anchorId = id;
        break;
      }
    }
    if (!anchorId) {
      for (const id of prevExpanded) {
        if (!expandedIds.has(id)) {
          anchorId = id;
          break;
        }
      }
    }

    // Fallback to selected node or root CEO node
    if (!anchorId) {
      anchorId = selectedId || 'ORG-0001';
    }

    const prevNode = prevLayout.nodes.find((n) => n.id === anchorId);
    const currNode = layout.nodes.find((n) => n.id === anchorId);

    if (prevNode && currNode) {
      // Keep the anchor node at the exact same screen position
      const prevScreenX = transform.x + prevNode.x * transform.scale;
      const prevScreenY = transform.y + prevNode.y * transform.scale;

      const nextX = prevScreenX - currNode.x * transform.scale;
      const nextY = prevScreenY - currNode.y * transform.scale;

      setTransform((prev) => ({
        ...prev,
        x: nextX,
        y: nextY,
      }));
    }
  }, [layout, expandedIds, selectedId]);

  // Focus on a specific node (from search navigation or node click)
  useEffect(() => {
    if (focusNodeId && containerRef.current) {
      const target = layout.nodes.find((n) => n.id === focusNodeId);
      if (target) {
        const rect = containerRef.current.getBoundingClientRect();
        const targetScale = 1.1; // Tech-zoom level for readable details
        const tx = rect.width / 2 - target.x * targetScale;
        const ty = rect.height / 2 - (target.y + NODE_HEIGHT / 2) * targetScale;
        animateTo(tx, ty, targetScale);
        onFocusHandled();
      }
    }
  }, [focusNodeId, layout]);

  function fitToView(animate = true) {
    if (!containerRef.current || layout.nodes.length === 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    const padX = 80;
    const padY = 60;

    const scale = Math.min(
      (rect.width - padX * 2) / layout.width,
      (rect.height - padY * 2) / layout.height,
      1.1
    );

    const tx = (rect.width - layout.width * scale) / 2;
    const ty = (rect.height - layout.height * scale) / 2;

    if (animate) {
      animateTo(tx, ty, scale);
    } else {
      setTransform({ x: tx, y: ty, scale });
    }
  }

  function animateTo(x: number, y: number, scale: number) {
    setIsTransitioning(true);
    setTransform({ x, y, scale });
    setTimeout(() => setIsTransitioning(false), 450);
  }

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleNativeWheel = (e: WheelEvent) => {
      // Prevent browser's native pinch-to-zoom or scroll
      e.preventDefault();

      setTransform((prev) => {
        // Adjust zoom speed based on whether it's a pinch (ctrlKey) or scroll
        const zoomFactor = e.ctrlKey ? 0.05 : 0.08;
        const delta = e.deltaY > 0 ? (1 - zoomFactor) : (1 + zoomFactor);
        const newScale = Math.max(0.08, Math.min(2.5, prev.scale * delta));

        const rect = container.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const newX = mouseX - (mouseX - prev.x) * (newScale / prev.scale);
        const newY = mouseY - (mouseY - prev.y) * (newScale / prev.scale);

        return { x: newX, y: newY, scale: newScale };
      });
    };

    // Attach with passive: false to allow e.preventDefault()
    container.addEventListener('wheel', handleNativeWheel, { passive: false });
    
    return () => {
      container.removeEventListener('wheel', handleNativeWheel);
    };
  }, []);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      setIsDragging(true);
      dragStart.current = {
        x: e.clientX,
        y: e.clientY,
        tx: transform.x,
        ty: transform.y,
      };
    },
    [transform]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      setTransform((prev) => ({
        ...prev,
        x: dragStart.current.tx + dx,
        y: dragStart.current.ty + dy,
      }));
    },
    [isDragging]
  );

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    setIsDragging(false);
    
    // If movement is very small, treat it as a click on empty canvas background
    const dx = Math.abs(e.clientX - dragStart.current.x);
    const dy = Math.abs(e.clientY - dragStart.current.y);
    if (dx < 5 && dy < 5 && onUnselect) {
      onUnselect();
    }
  }, [onUnselect]);

  // Touch support
  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length === 1) {
        setIsDragging(true);
        dragStart.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          tx: transform.x,
          ty: transform.y,
        };
      }
    },
    [transform]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!isDragging || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - dragStart.current.x;
      const dy = e.touches[0].clientY - dragStart.current.y;
      setTransform((prev) => ({
        ...prev,
        x: dragStart.current.tx + dx,
        y: dragStart.current.ty + dy,
      }));
    },
    [isDragging]
  );

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Generate SVG connection paths
  function renderEdges() {
    return layout.edges.map((edge) => {
      const midY = (edge.fromY + edge.toY) / 2;
      const path = `M ${edge.fromX} ${edge.fromY}
        C ${edge.fromX} ${midY},
          ${edge.toX} ${midY},
          ${edge.toX} ${edge.toY}`;

      const isHighlighted =
        hasSearchQuery &&
        highlightedIds.has(edge.toId);

      return (
        <path
          key={`${edge.fromId}-${edge.toId}`}
          d={path}
          className={`canvas-edge ${isHighlighted ? 'canvas-edge--highlighted' : ''} ${hasSearchQuery && !isHighlighted ? 'canvas-edge--dimmed' : ''}`}
        />
      );
    });
  }

  return (
    <div
      ref={containerRef}
      className={`org-canvas ${isDragging ? 'org-canvas--dragging' : ''}`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Toolbar */}
      <div className="canvas-toolbar">
        <button
          className="canvas-toolbar__btn"
          onClick={() =>
            setTransform((p) => ({
              ...p,
              scale: Math.min(2.5, p.scale * 1.2),
            }))
          }
          title="הגדל"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
        <button
          className="canvas-toolbar__btn"
          onClick={() =>
            setTransform((p) => ({
              ...p,
              scale: Math.max(0.08, p.scale * 0.8),
            }))
          }
          title="הקטן"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M3 8H13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
        <button
          className="canvas-toolbar__btn"
          onClick={() => fitToView(true)}
          title="התאם לתצוגה"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.4" />
            <path d="M5 8H11M8 5V11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity="0.5" />
          </svg>
        </button>
      </div>

      {/* Scale indicator */}
      <div className="canvas-scale">
        {Math.round(transform.scale * 100)}%
      </div>

      {/* Pannable/zoomable content */}
      <div
        className="canvas-content"
        style={{
          transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
          transition: isTransitioning ? 'transform 400ms cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
        }}
      >
        {/* SVG connections layer */}
        <svg
          className="canvas-edges"
          style={{
            width: layout.width,
            height: layout.height,
          }}
        >
          {renderEdges()}
        </svg>

        {/* Nodes layer */}
        {layout.nodes.map((pn) => (
          <div
            key={pn.id}
            className="canvas-node-wrapper"
            style={{
              transform: `translate(${pn.x - NODE_WIDTH / 2}px, ${pn.y}px)`,
            }}
          >
            <OrgNode
              node={pn.node}
              isExpanded={expandedIds.has(pn.id)}
              isSelected={selectedId === pn.id}
              isHighlighted={hasSearchQuery && highlightedIds.has(pn.id)}
              isDimmed={hasSearchQuery && !highlightedIds.has(pn.id)}
              onToggle={onToggle}
              onSelect={onSelect}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
