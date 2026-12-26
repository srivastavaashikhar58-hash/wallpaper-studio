import type { RefObject } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import {
  DEVICE_FORMATS,
  type DeviceFormatKey,
  type FilterCategory,
  type ResolutionFilter,
  type SortOption,
} from '../types/wallpaper';

interface SearchAndFiltersProps {
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: FilterCategory;
  onSelectCategory: (category: FilterCategory) => void;
  categories: FilterCategory[];
  categoryCounts: Record<FilterCategory, number>;
  deviceFilter: 'all' | DeviceFormatKey;
  onDeviceChange: (device: 'all' | DeviceFormatKey) => void;
  resolutionFilter: ResolutionFilter;
  onResolutionChange: (res: ResolutionFilter) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  showExtendedFilters?: boolean;
}

export function SearchAndFilters({
  searchInputRef,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  categories,
  categoryCounts,
  deviceFilter,
  onDeviceChange,
  resolutionFilter,
  onResolutionChange,
  sortBy,
  onSortChange,
  showExtendedFilters = true,
}: SearchAndFiltersProps) {
  return (
    <section className="toolbar-wrap" aria-label="Search and filter wallpapers">
      <div className="toolbar-top">
        <div className="search-field">
          <span className="search-icon" aria-hidden="true">
            <Search size={15} strokeWidth={1.8} />
          </span>
          <label htmlFor="wallpaper-search" className="sr-only">
            Search wallpapers by title, category, mood, or supported aspect ratio
          </label>
          <input
            ref={searchInputRef}
            id="wallpaper-search"
            type="search"
            className="search-input"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search wallpapers, moods, 4K, 21:9..."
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
              <X size={13} strokeWidth={2} aria-hidden="true" />
            </button>
          ) : (
            <span className="search-kbd" aria-hidden="true">
              /
            </span>
          )}
        </div>

        {showExtendedFilters && (
          <div className="filter-controls">
            <div className="select-wrap">
              <label htmlFor="device-filter" className="sr-only">
                Filter by device format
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
              <ChevronDown
                size={14}
                className="select-chevron"
                aria-hidden="true"
              />
            </div>

            <div className="select-wrap">
              <label htmlFor="resolution-filter" className="sr-only">
                Filter by resolution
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
                <option value="4k">4K / Ultrawide (3440px+)</option>
                <option value="2k">2K+ (2048px+)</option>
                <option value="hd">HD+ (1080px+)</option>
              </select>
              <ChevronDown
                size={14}
                className="select-chevron"
                aria-hidden="true"
              />
            </div>

            <div className="select-wrap">
              <label htmlFor="sort-filter" className="sr-only">
                Sort wallpapers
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
              <ChevronDown
                size={14}
                className="select-chevron"
                aria-hidden="true"
              />
            </div>
          </div>
        )}
      </div>

      <div
        className="category-strip"
        role="tablist"
        aria-label="Wallpaper categories"
      >
        {categories.map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`category-btn ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelectCategory(category)}
            >
              <span>{category}</span>
              <span className="category-count">
                {categoryCounts[category] ?? 0}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
