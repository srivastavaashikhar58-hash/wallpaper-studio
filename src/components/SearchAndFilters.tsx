import { useEffect, useState, type RefObject } from 'react';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  DEVICE_FORMATS,
  DEVICE_FORMAT_MAP,
  type ArtworkTypeFilter,
  type CollectionKey,
  type DeviceFormatKey,
  type ResolutionFilter,
  type SortOption,
} from '../types/wallpaper';

export interface CollectionOption {
  key: CollectionKey;
  label: string;
  count: number;
}

interface SearchAndFiltersProps {
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCollection: CollectionKey;
  onSelectCollection: (collection: CollectionKey) => void;
  collections: CollectionOption[];
  deviceFilter: 'all' | DeviceFormatKey;
  onDeviceChange: (device: 'all' | DeviceFormatKey) => void;
  resolutionFilter: ResolutionFilter;
  onResolutionChange: (res: ResolutionFilter) => void;
  characterFilter: string;
  onCharacterChange: (character: string) => void;
  characters: string[];
  artworkTypeFilter: ArtworkTypeFilter;
  onArtworkTypeChange: (type: ArtworkTypeFilter) => void;
  hasReviewPending?: boolean;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  resultCount: number;
  onResetAll: () => void;
}

const ARTWORK_TYPE_LABELS: Record<ArtworkTypeFilter, string> = {
  all: 'All Types',
  original: 'Original',
  procedural: 'Procedural',
  'ai-generated': 'AI-Generated',
  'review-pending': 'Review Pending',
};

const RESOLUTION_LABELS: Record<ResolutionFilter, string> = {
  all: 'Any Resolution',
  '4k': '4K / UWQHD',
  '2k': '2K+',
  hd: 'HD+',
};

export function SearchAndFilters({
  searchInputRef,
  searchQuery,
  onSearchChange,
  selectedCollection,
  onSelectCollection,
  collections,
  deviceFilter,
  onDeviceChange,
  resolutionFilter,
  onResolutionChange,
  characterFilter,
  onCharacterChange,
  characters,
  artworkTypeFilter,
  onArtworkTypeChange,
  hasReviewPending = false,
  sortBy,
  onSortChange,
  resultCount,
  onResetAll,
}: SearchAndFiltersProps) {
  const [panelOpen, setPanelOpen] = useState(false);

  const secondaryFilterCount =
    Number(deviceFilter !== 'all') +
    Number(resolutionFilter !== 'all') +
    Number(characterFilter !== 'all') +
    Number(artworkTypeFilter !== 'all') +
    Number(sortBy !== 'featured');

  useEffect(() => {
    if (!panelOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPanelOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [panelOpen]);

  const activeTokens: Array<{ key: string; label: string; onClear: () => void }> =
    [];

  if (selectedCollection !== 'All') {
    activeTokens.push({
      key: 'collection',
      label: selectedCollection,
      onClear: () => onSelectCollection('All'),
    });
  }
  if (deviceFilter !== 'all') {
    const def = DEVICE_FORMAT_MAP[deviceFilter];
    activeTokens.push({
      key: 'device',
      label: `${def.label} ${def.aspectRatio}`,
      onClear: () => onDeviceChange('all'),
    });
  }
  if (resolutionFilter !== 'all') {
    activeTokens.push({
      key: 'resolution',
      label: RESOLUTION_LABELS[resolutionFilter],
      onClear: () => onResolutionChange('all'),
    });
  }
  if (characterFilter !== 'all') {
    activeTokens.push({
      key: 'character',
      label: characterFilter,
      onClear: () => onCharacterChange('all'),
    });
  }
  if (artworkTypeFilter !== 'all') {
    activeTokens.push({
      key: 'type',
      label: ARTWORK_TYPE_LABELS[artworkTypeFilter],
      onClear: () => onArtworkTypeChange('all'),
    });
  }
  if (searchQuery.trim()) {
    activeTokens.push({
      key: 'search',
      label: `"${searchQuery.trim()}"`,
      onClear: () => onSearchChange(''),
    });
  }
  if (sortBy !== 'featured') {
    activeTokens.push({
      key: 'sort',
      label: 'Newest',
      onClear: () => onSortChange('featured'),
    });
  }

  return (
    <section className="toolbar-wrap" aria-label="Search and filter wallpapers">
      <div className="toolbar-primary">
        <div className="search-field">
          <span className="search-icon" aria-hidden="true">
            <Search size={16} strokeWidth={1.8} />
          </span>
          <label htmlFor="wallpaper-search" className="sr-only">
            Search wallpapers by title, character, mood, or aspect ratio
          </label>
          <input
            ref={searchInputRef}
            id="wallpaper-search"
            type="search"
            className="search-input"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search titles, characters, moods, 4K, 21:9..."
            autoComplete="off"
            spellCheck={false}
          />
          {searchQuery ? (
            <button
              type="button"
              className="search-clear"
              onClick={() => {
                onSearchChange('');
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search query"
            >
              <X size={14} strokeWidth={2} aria-hidden="true" />
            </button>
          ) : (
            <span className="search-kbd" aria-hidden="true">
              /
            </span>
          )}
        </div>

        <div className="toolbar-controls-right">
          <div className="collection-picker-wrap">
            <label htmlFor="collection-filter" className="sr-only">
              Collection
            </label>
            <div className="select-wrap select-wrap-collection">
              <select
                id="collection-filter"
                className="filter-select filter-select-strong"
                value={selectedCollection}
                onChange={(e) =>
                  onSelectCollection(e.target.value as CollectionKey)
                }
              >
                {collections.map((col) => (
                  <option key={col.key} value={col.key}>
                    {col.label} ({col.count})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            className={`filters-toggle-btn ${panelOpen ? 'is-open' : ''} ${secondaryFilterCount > 0 ? 'has-active' : ''}`}
            onClick={() => setPanelOpen((prev) => !prev)}
            aria-expanded={panelOpen}
            aria-controls="expandable-filter-panel"
          >
            <SlidersHorizontal size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>Filters</span>
            {secondaryFilterCount > 0 && (
              <span className="filters-count-badge" aria-label={`${secondaryFilterCount} active`}>
                {secondaryFilterCount}
              </span>
            )}
            <ChevronDown
              size={14}
              strokeWidth={1.8}
              className={`filters-chevron ${panelOpen ? 'is-rotated' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {panelOpen && (
        <div
          id="expandable-filter-panel"
          className="filter-panel"
          role="region"
          aria-label="Secondary wallpaper filters"
        >
          <div className="filter-panel-grid">
            <div className="filter-panel-field">
              <label htmlFor="device-filter" className="filter-panel-label">
                Device
              </label>
              <select
                id="device-filter"
                className="filter-select"
                value={deviceFilter}
                onChange={(e) =>
                  onDeviceChange(e.target.value as 'all' | DeviceFormatKey)
                }
              >
                <option value="all">All Devices</option>
                {DEVICE_FORMATS.map((fmt) => (
                  <option key={fmt.key} value={fmt.key}>
                    {fmt.label} ({fmt.aspectRatio})
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-panel-field">
              <label htmlFor="resolution-filter" className="filter-panel-label">
                Resolution
              </label>
              <select
                id="resolution-filter"
                className="filter-select"
                value={resolutionFilter}
                onChange={(e) =>
                  onResolutionChange(e.target.value as ResolutionFilter)
                }
              >
                <option value="all">Any Resolution</option>
                <option value="4k">4K / UWQHD (3440px+)</option>
                <option value="2k">2K+ (2048px+)</option>
                <option value="hd">HD+ (1080px+)</option>
              </select>
            </div>

            {characters.length > 0 && (
              <div className="filter-panel-field">
                <label htmlFor="character-filter" className="filter-panel-label">
                  Character
                </label>
                <select
                  id="character-filter"
                  className="filter-select"
                  value={characterFilter}
                  onChange={(e) => onCharacterChange(e.target.value)}
                >
                  <option value="all">All Characters</option>
                  {characters.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="filter-panel-field">
              <label htmlFor="type-filter" className="filter-panel-label">
                Artwork Type
              </label>
              <select
                id="type-filter"
                className="filter-select"
                value={artworkTypeFilter}
                onChange={(e) =>
                  onArtworkTypeChange(e.target.value as ArtworkTypeFilter)
                }
              >
                <option value="all">All Types</option>
                <option value="original">Original</option>
                <option value="procedural">Procedural</option>
                <option value="ai-generated">AI-Generated</option>
                {hasReviewPending && (
                  <option value="review-pending">Review Pending</option>
                )}
              </select>
            </div>

            <div className="filter-panel-field">
              <label htmlFor="sort-filter" className="filter-panel-label">
                Sort
              </label>
              <select
                id="sort-filter"
                className="filter-select"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
              >
                <option value="featured">Featured</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>

          <div className="filter-panel-footer">
            <span className="filter-panel-hint">
              {secondaryFilterCount === 0
                ? 'Showing all matching formats and sources.'
                : `${secondaryFilterCount} secondary ${secondaryFilterCount === 1 ? 'filter' : 'filters'} applied.`}
            </span>
            <button
              type="button"
              className="results-reset"
              onClick={() => setPanelOpen(false)}
            >
              Done
            </button>
          </div>
        </div>
      )}

      <div className="results-bar" aria-live="polite">
        <div className="results-left">
          <span className="results-count">
            {resultCount} {resultCount === 1 ? 'wallpaper' : 'wallpapers'}
          </span>

          {activeTokens.length > 0 && (
            <div className="active-filters" aria-label="Active filters">
              {activeTokens.map((token) => (
                <button
                  key={token.key}
                  type="button"
                  className="active-filter-chip"
                  onClick={token.onClear}
                  aria-label={`Remove filter ${token.label}`}
                >
                  <span>{token.label}</span>
                  <X size={11} strokeWidth={2.2} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </div>

        {activeTokens.length > 0 && (
          <button
            type="button"
            className="results-reset"
            onClick={onResetAll}
          >
            Clear all
          </button>
        )}
      </div>
    </section>
  );
}
