import type { RefObject } from 'react';
import { Search, X } from 'lucide-react';
import type { FilterCategory } from '../types/wallpaper';

interface SearchAndFiltersProps {
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: FilterCategory;
  onSelectCategory: (category: FilterCategory) => void;
  categories: FilterCategory[];
  categoryCounts: Record<FilterCategory, number>;
}

export function SearchAndFilters({
  searchInputRef,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  categories,
  categoryCounts,
}: SearchAndFiltersProps) {
  return (
    <section className="toolbar" aria-label="Search and filter wallpapers">
      <div className="search-field">
        <span className="search-icon" aria-hidden="true">
          <Search size={17} strokeWidth={1.8} />
        </span>
        <label htmlFor="wallpaper-search" className="sr-only">
          Search wallpapers by title, mood, category, or resolution
        </label>
        <input
          ref={searchInputRef}
          id="wallpaper-search"
          type="search"
          className="search-input"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search titles, moods, colors, or 4K..."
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
              className={`category-pill ${isActive ? 'is-active' : ''}`}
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
