import { useState, useRef, useEffect } from 'react';
import type { TreeNode, SearchResult } from '../types';
import { countAllDescendants } from '../utils/buildTree';

interface ChatPanelProps {
  searchQuery: string;
  onSearch: (query: string) => void;
  searchResults: SearchResult[];
  selectedNode: TreeNode | null;
  onNavigate: (id: string) => void;
  isOpen: boolean;
  onToggleOpen: () => void;
}

const LEVEL_COLORS: Record<string, string> = {
  '1': '#D97706',
  '2': '#059669',
  '3': '#2563EB',
  '4': '#7C3AED',
  '5': '#DB2777',
  '6': '#64748B',
};

const ENTITY_LABELS: Record<string, string> = {
  'מנכ״ל': '👑',
  'סמנכ״ל/ית': '🏢',
  'ראש אגף/יחידה': '📋',
  'ראש תחום': '🎯',
  'ראש צוות': '👥',
  'עובד/ת': '👤',
};

function getInitials(first: string, last: string): string {
  return `${first.charAt(0)}${last.charAt(0)}`;
}

export default function ChatPanel({
  searchQuery,
  onSearch,
  searchResults,
  selectedNode,
  onNavigate,
  isOpen,
  onToggleOpen,
}: ChatPanelProps) {
  const [inputValue, setInputValue] = useState(searchQuery);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setInputValue(searchQuery);
  }, [searchQuery]);

  function handleInputChange(value: string) {
    setInputValue(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onSearch(value);
    }, 200);
  }

  function handleClear() {
    setInputValue('');
    onSearch('');
    inputRef.current?.focus();
  }

  // Scroll results to top when results change
  useEffect(() => {
    if (resultsRef.current) {
      resultsRef.current.scrollTop = 0;
    }
  }, [searchResults]);

  return (
    <>
      {/* Mobile toggle */}
      <button className="chat-toggle" onClick={onToggleOpen} aria-label="פתח חיפוש">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.6" />
          <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>

      <aside className={`chat-panel ${isOpen ? 'chat-panel--open' : ''}`}>
        {/* Header */}
        <div className="chat-panel__header">
          <div className="chat-panel__header-content">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="chat-panel__logo">
              <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="10" cy="10" r="4" fill="currentColor" opacity="0.2" />
              <path d="M10 6V14M6 10H14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
            <h1 className="chat-panel__title">מבנה ארגוני</h1>
          </div>
          <button className="chat-panel__close" onClick={onToggleOpen} aria-label="סגור">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M5 5L13 13M13 5L5 13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Content area */}
        <div className="chat-panel__content" ref={resultsRef}>
          {/* Selected person detail card */}
          {selectedNode && !searchQuery && (
            <div className="person-detail">
              <div className="person-detail__header">
                <div
                  className="person-detail__avatar"
                  style={{
                    background: LEVEL_COLORS[selectedNode.person['Org Level']] || '#64748B',
                  }}
                >
                  {getInitials(
                    selectedNode.person['First Name'],
                    selectedNode.person['Last Name']
                  )}
                </div>
                <div>
                  <div className="person-detail__name">
                    {selectedNode.person['First Name']}{' '}
                    {selectedNode.person['Last Name']}
                  </div>
                  <div className="person-detail__job">
                    {selectedNode.person['Job Title']}
                  </div>
                </div>
              </div>

              <div className="person-detail__fields">
                {selectedNode.person['Entity Type'] && (
                  <div className="person-detail__field">
                    <span className="person-detail__label">סוג</span>
                    <span className="person-detail__value">
                      {ENTITY_LABELS[selectedNode.person['Entity Type']] || ''}
                      {' '}{selectedNode.person['Entity Type']}
                    </span>
                  </div>
                )}
                {selectedNode.person.Division && (
                  <div className="person-detail__field">
                    <span className="person-detail__label">חטיבה</span>
                    <span className="person-detail__value">
                      {selectedNode.person.Division}
                    </span>
                  </div>
                )}
                {selectedNode.person.Unit && (
                  <div className="person-detail__field">
                    <span className="person-detail__label">אגף</span>
                    <span className="person-detail__value">
                      {selectedNode.person.Unit}
                    </span>
                  </div>
                )}
                {selectedNode.person.Domain && (
                  <div className="person-detail__field">
                    <span className="person-detail__label">תחום</span>
                    <span className="person-detail__value">
                      {selectedNode.person.Domain}
                    </span>
                  </div>
                )}
                {selectedNode.person.Team && (
                  <div className="person-detail__field">
                    <span className="person-detail__label">צוות</span>
                    <span className="person-detail__value">
                      {selectedNode.person.Team}
                    </span>
                  </div>
                )}
                {selectedNode.person.Email && (
                  <div className="person-detail__field">
                    <span className="person-detail__label">אימייל</span>
                    <span className="person-detail__value person-detail__value--email">
                      {selectedNode.person.Email}
                    </span>
                  </div>
                )}
                <div className="person-detail__field">
                  <span className="person-detail__label">כפופים ישירים</span>
                  <span className="person-detail__value">
                    {selectedNode.children.length}
                  </span>
                </div>
                {selectedNode.children.length > 0 && (
                  <div className="person-detail__field">
                    <span className="person-detail__label">סה״כ עובדים תחתיו</span>
                    <span className="person-detail__value">
                      {countAllDescendants(selectedNode)}
                    </span>
                  </div>
                )}
                {selectedNode.person.Notes && (
                  <div className="person-detail__field">
                    <span className="person-detail__label">הערות</span>
                    <span className="person-detail__value">
                      {selectedNode.person.Notes}
                    </span>
                  </div>
                )}
              </div>

              {/* Direct reports chips */}
              {selectedNode.children.length > 0 && (
                <div className="person-detail__reports">
                  <div className="person-detail__reports-label">כפופים ישירים</div>
                  <div className="person-detail__reports-list">
                    {selectedNode.children.map((child) => (
                      <button
                        key={child.id}
                        className="person-detail__report-chip"
                        onClick={() => onNavigate(child.id)}
                      >
                        <span
                          className="person-detail__report-dot"
                          style={{
                            background:
                              LEVEL_COLORS[child.person['Org Level']] || '#64748B',
                          }}
                        />
                        {child.person['First Name']} {child.person['Last Name']}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Search results */}
          {searchQuery && (
            <div className="search-results">
              <div className="search-results__count">
                {searchResults.length > 0
                  ? `נמצאו ${searchResults.length} תוצאות`
                  : 'לא נמצאו תוצאות'}
              </div>
              {searchResults.map((result) => (
                <button
                  key={result.node.id}
                  className={`search-result-card ${selectedNode?.id === result.node.id ? 'search-result-card--active' : ''}`}
                  onClick={() => onNavigate(result.node.id)}
                >
                  <div
                    className="search-result-card__avatar"
                    style={{
                      background:
                        LEVEL_COLORS[result.node.person['Org Level']] || '#64748B',
                    }}
                  >
                    {getInitials(
                      result.node.person['First Name'],
                      result.node.person['Last Name']
                    )}
                  </div>
                  <div className="search-result-card__info">
                    <div className="search-result-card__name">
                      {result.node.person['First Name']}{' '}
                      {result.node.person['Last Name']}
                    </div>
                    <div className="search-result-card__meta">
                      {result.node.person['Job Title']}
                    </div>
                    <div className="search-result-card__match">
                      <span className="search-result-card__match-field">
                        {result.matchField}:
                      </span>{' '}
                      {result.matchText}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Empty state */}
          {!selectedNode && !searchQuery && (
            <div className="chat-panel__empty">
              <div className="chat-panel__empty-icon">🏗️</div>
              <p className="chat-panel__empty-text">
                חפשו עובדים, צוותים או תפקידים
              </p>
              <p className="chat-panel__empty-hint">
                לחצו על צומת בעץ כדי לראות פרטים
              </p>
            </div>
          )}
        </div>

        {/* Search input */}
        <div className="chat-panel__input-area">
          <div className="chat-panel__input-wrapper">
            <svg
              className="chat-panel__input-icon"
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
            >
              <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.4" />
              <path
                d="M12.5 12.5L16 16"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
            <input
              ref={inputRef}
              type="text"
              className="chat-panel__input"
              placeholder="חיפוש לפי שם, תפקיד, צוות..."
              value={inputValue}
              onChange={(e) => handleInputChange(e.target.value)}
              dir="rtl"
            />
            {inputValue && (
              <button
                className="chat-panel__input-clear"
                onClick={handleClear}
                aria-label="נקה חיפוש"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path
                    d="M4 4L10 10M10 4L4 10"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
