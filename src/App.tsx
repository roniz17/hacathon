import { useState, useMemo, useCallback } from 'react';
import data from './data.json';
import type { OrgPerson, SearchResult } from './types';
import { buildTree, getAncestorIds, findNode } from './utils/buildTree';
import { computeLayout } from './utils/layoutTree';
import { searchTree } from './utils/search';
import OrgCanvas from './components/OrgCanvas';
import ChatPanel from './components/ChatPanel';

function App() {
  const tree = useMemo(() => buildTree(data as OrgPerson[]), []);

  // Start with CEO expanded to show direct reports
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(['ORG-0001'])
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [focusNodeId, setFocusNodeId] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(true);

  const layout = useMemo(
    () => computeLayout(tree, expandedIds),
    [tree, expandedIds]
  );

  const highlightedIds = useMemo(
    () => new Set(searchResults.map((r) => r.node.id)),
    [searchResults]
  );

  const selectedNode = useMemo(
    () => (selectedId ? findNode(tree, selectedId) : null),
    [tree, selectedId]
  );

  const toggleNode = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleSearch = useCallback(
    (query: string) => {
      setSearchQuery(query);
      if (!query.trim()) {
        setSearchResults([]);
        return;
      }
      const results = searchTree(tree, query);
      setSearchResults(results);

      // Auto-expand paths to all matched nodes
      if (results.length > 0 && results.length <= 50) {
        setExpandedIds((prev) => {
          const next = new Set(prev);
          for (const result of results) {
            const ancestors = getAncestorIds(result.node.id, tree);
            for (const a of ancestors) next.add(a);
          }
          return next;
        });
      }
    },
    [tree]
  );

  const navigateToNode = useCallback(
    (id: string) => {
      // Expand all ancestors so the node is visible
      const ancestors = getAncestorIds(id, tree);
      setExpandedIds((prev) => {
        const next = new Set(prev);
        for (const a of ancestors) next.add(a);
        return next;
      });
      setSelectedId(id);
      // Trigger canvas focus after a tick (layout needs to recalculate)
      setTimeout(() => setFocusNodeId(id), 50);
    },
    [tree]
  );

  const handleFocusHandled = useCallback(() => {
    setFocusNodeId(null);
  }, []);

  return (
    <div className="app" dir="rtl">
      <ChatPanel
        searchQuery={searchQuery}
        onSearch={handleSearch}
        searchResults={searchResults}
        selectedNode={selectedNode}
        onNavigate={navigateToNode}
        isOpen={chatOpen}
        onToggleOpen={() => setChatOpen((v) => !v)}
      />
      <OrgCanvas
        layout={layout}
        expandedIds={expandedIds}
        selectedId={selectedId}
        highlightedIds={highlightedIds}
        hasSearchQuery={!!searchQuery.trim()}
        onToggle={toggleNode}
        onSelect={(id) => {
          setSelectedId(id);
          setSearchQuery('');
          setSearchResults([]);
          setFocusNodeId(id);
        }}
        onUnselect={() => {
          setSelectedId(null);
        }}
        focusNodeId={focusNodeId}
        onFocusHandled={handleFocusHandled}
      />
    </div>
  );
}

export default App;
