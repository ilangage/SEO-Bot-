'use client';

import { useState, useMemo } from 'react';
import {
  ChevronUp,
  ChevronDown,
  Bookmark,
  BookmarkCheck,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CompetitionBadge } from '@/components/CompetitionBadge';
import { TrendSparkline } from '@/components/TrendSparkline';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';

export interface KeywordRow {
  id: string;
  keyword: string;
  searchVolume: number;
  cpc: number;
  competition: 'Low' | 'Medium' | 'High';
  trend: number[];
  saved?: boolean;
  locationLabel?: string;
}

interface KeywordDataTableProps {
  data?: KeywordRow[];
  hasSearched?: boolean;
  isLoading?: boolean;
  savedKeywordIds?: Set<string>;
  onSaveKeyword?: (id: string, saved: boolean) => void;
  volumeMin?: number;
  volumeMax?: number;
  competitionLevels?: string[];
  locationLabel?: string;
  locationCounts?: Record<string, number>;
  locationFilter?: string | null;
  onLocationFilterChange?: (label: string | null) => void;
}

type SortKey = 'keyword' | 'searchVolume' | 'cpc' | 'competition';
type SortOrder = 'asc' | 'desc';

const ITEMS_PER_PAGE_OPTIONS = [10, 25, 50, 100];

export function KeywordDataTable({
  data,
  hasSearched = false,
  isLoading = false,
  savedKeywordIds = new Set(),
  onSaveKeyword,
  volumeMin = 0,
  volumeMax = 50000,
  competitionLevels = ['Low', 'Medium', 'High'],
  locationLabel,
  locationCounts = {},
  locationFilter = null,
  onLocationFilterChange,
}: KeywordDataTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('searchVolume');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [keywordSearch, setKeywordSearch] = useState('');

  // Filter and sort data (no mock fallback - show empty state when no search)
  const tableData = useMemo(() => data ?? [], [data]);

  const maxSearchVolume = useMemo(() => {
    if (!tableData.length) return 1;
    return tableData.reduce(
      (max, item) => (item.searchVolume > max ? item.searchVolume : max),
      1
    );
  }, [tableData]);

  const filteredData = useMemo(() => {
    const q = keywordSearch.trim().toLowerCase();
    return tableData
      .filter((item) => {
        const volumeMatch =
          item.searchVolume >= volumeMin && item.searchVolume <= volumeMax;
        const competitionMatch = competitionLevels.includes(item.competition);
        const keywordMatch = !q || item.keyword.toLowerCase().includes(q);
        const locationMatch =
          !locationFilter ||
          (item.locationLabel ?? locationLabel) === locationFilter;
        return volumeMatch && competitionMatch && keywordMatch && locationMatch;
      })
      .sort((a, b) => {
        let aVal = a[sortKey];
        let bVal = b[sortKey];

        if (sortKey === 'competition') {
          const competitionOrder = { Low: 0, Medium: 1, High: 2 };
          aVal =
            competitionOrder[aVal as keyof typeof competitionOrder];
          bVal =
            competitionOrder[bVal as keyof typeof competitionOrder];
        }

        if (typeof aVal === 'number' && typeof bVal === 'number') {
          return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
        }

        const aStr = String(aVal).toLowerCase();
        const bStr = String(bVal).toLowerCase();
        return sortOrder === 'asc'
          ? aStr.localeCompare(bStr)
          : bStr.localeCompare(aStr);
      });
  }, [tableData, volumeMin, volumeMax, competitionLevels, keywordSearch, locationFilter, locationLabel, sortKey, sortOrder]);

  // Per-location keyword count (after volume, competition, keyword search filters)
  const filteredCountByLocation = useMemo(() => {
    const q = keywordSearch.trim().toLowerCase();
    const counts: Record<string, number> = {};
    for (const item of tableData) {
      const volumeMatch = item.searchVolume >= volumeMin && item.searchVolume <= volumeMax;
      const competitionMatch = competitionLevels.includes(item.competition);
      const keywordMatch = !q || item.keyword.toLowerCase().includes(q);
      if (!volumeMatch || !competitionMatch || !keywordMatch) continue;
      const label = item.locationLabel ?? locationLabel ?? 'Unknown';
      counts[label] = (counts[label] ?? 0) + 1;
    }
    return counts;
  }, [tableData, volumeMin, volumeMax, competitionLevels, keywordSearch, locationLabel]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  const handleSaveKeyword = (id: string) => {
    const currentlySaved = savedKeywordIds.has(id);
    onSaveKeyword?.(id, !currentlySaved);
  };

  const SortIcon = ({
    columnKey,
  }: {
    columnKey: SortKey;
  }) => {
    if (sortKey !== columnKey) {
      return <div className="w-4 h-4" />;
    }
    return sortOrder === 'asc' ? (
      <ChevronUp className="w-4 h-4" />
    ) : (
      <ChevronDown className="w-4 h-4" />
    );
  };

  if (isLoading) {
    return <LoadingSkeleton />;
  }

  if (!hasSearched) {
    return (
      <div className="border border-border rounded-lg bg-card p-12 text-center">
        <Search className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
        <p className="text-muted-foreground font-medium">Enter keywords and click Search to start</p>
        <p className="text-sm text-muted-foreground/80 mt-1">Add seed keywords above, select locations, then press Search</p>
      </div>
    );
  }

  const displayLabel = (row: KeywordRow) => row.locationLabel ?? locationLabel;

  return (
    <div className="space-y-4">
      {/* Location chips - cities where keywords were found */}
      {Object.keys(locationCounts).length > 0 && onLocationFilterChange && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Keywords by location:</span>
          <button
            type="button"
            onClick={() => onLocationFilterChange(null)}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              !locationFilter
                ? 'bg-accent text-accent-foreground border-accent'
                : 'bg-secondary/50 border-border text-foreground hover:bg-secondary'
            }`}
          >
            All
          </button>
          {Object.keys(locationCounts).map((label) => {
            const count = filteredCountByLocation[label] ?? 0;
            return (
              <button
                key={label}
                type="button"
                onClick={() => onLocationFilterChange(label)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                  locationFilter === label
                    ? 'bg-accent text-accent-foreground border-accent'
                    : 'bg-secondary/50 border-border text-foreground hover:bg-secondary'
                }`}
              >
                {label} ({count}) keywords
              </button>
            );
          })}
        </div>
      )}

      {/* Keyword search filter */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Filter keywords (e.g. seo, backlinks)..."
          value={keywordSearch}
          onChange={(e) => {
            setKeywordSearch(e.target.value);
            setCurrentPage(1);
          }}
          className="w-full pl-10 pr-4 py-2 rounded-lg bg-secondary text-foreground placeholder:text-muted-foreground border border-border focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 text-sm"
        />
      </div>

      {/* Table */}
      <div className="border border-border rounded-lg overflow-hidden bg-card">
        {/* Header - clearly separated from body rows */}
        <div
          className="hidden md:grid bg-secondary/70 border-b-2 border-border px-6 py-3 gap-4"
          style={{ gridTemplateColumns: 'minmax(0,2fr) 80px minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) 100px' }}
        >
          <button
            onClick={() => handleSort('keyword')}
            className="flex items-center gap-2 font-semibold text-foreground hover:text-accent transition-colors text-sm text-left"
          >
            Keyword
            <SortIcon columnKey="keyword" />
          </button>
          <span className="font-semibold text-foreground text-sm">Location</span>
          <button
            onClick={() => handleSort('searchVolume')}
            className="flex items-center gap-2 font-semibold text-foreground hover:text-accent transition-colors text-sm text-left"
          >
            Search Volume
            <SortIcon columnKey="searchVolume" />
          </button>
          <button
            onClick={() => handleSort('cpc')}
            className="flex items-center gap-2 font-semibold text-foreground hover:text-accent transition-colors text-sm text-left"
          >
            CPC (USD)
            <SortIcon columnKey="cpc" />
          </button>
          <button
            onClick={() => handleSort('competition')}
            className="flex items-center gap-2 font-semibold text-foreground hover:text-accent transition-colors text-sm text-left"
          >
            Competition
            <SortIcon columnKey="competition" />
          </button>
          <span className="font-semibold text-foreground text-sm">Actions</span>
        </div>

        {/* Body - Desktop table */}
        <div className="divide-y divide-border">
          {paginatedData.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-muted-foreground">
                No keywords found matching your filters
              </p>
            </div>
          ) : (
            paginatedData.map((item) => (
              <div
                key={item.id}
                className="hidden md:grid px-6 py-4 gap-4 items-center hover:bg-secondary/30 transition-colors group"
                style={{ gridTemplateColumns: 'minmax(0,2fr) 80px minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) 100px' }}
              >
                {/* Keyword - keyword only, no location badge */}
                <div className="min-w-0">
                  <p className="font-semibold text-foreground text-sm group-hover:text-accent transition-colors truncate">
                    {item.keyword}
                  </p>
                  <div className="mt-1">
                    <TrendSparkline
                      data={item.trend}
                      color="#6366f1"
                      height={20}
                    />
                  </div>
                </div>

                {/* Location - separate column for city/country */}
                <div>
                  {(displayLabel(item) || locationLabel) && (
                    <Badge
                      variant="outline"
                      className="text-[10px] px-1.5 py-0.5 font-medium bg-secondary/50 border-border text-muted-foreground"
                    >
                      {displayLabel(item) ?? locationLabel}
                    </Badge>
                  )}
                </div>

                {/* Search Volume */}
                <div>
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-foreground">
                      {item.searchVolume.toLocaleString()}
                    </p>
                    <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full transition-all"
                        style={{
                          width: `${Math.min(
                            (item.searchVolume / maxSearchVolume) * 100,
                            100
                          ).toFixed(2)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* CPC */}
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    ${(item.cpc ?? 0).toFixed(2)}
                  </p>
                  <p className="text-xs text-muted-foreground">per click</p>
                </div>

                {/* Competition */}
                <div>
                  <CompetitionBadge level={item.competition} />
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSaveKeyword(item.id)}
                    className="gap-2 text-muted-foreground hover:text-accent hover:bg-accent/10"
                  >
                    {savedKeywordIds.has(item.id) ? (
                      <>
                        <BookmarkCheck className="w-4 h-4" />
                        <span className="hidden sm:inline text-xs">Saved</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-4 h-4" />
                        <span className="hidden sm:inline text-xs">Save</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Mobile cards */}
        {paginatedData.length > 0 && (
          <div className="md:hidden divide-y divide-border">
            {paginatedData.map((item) => (
              <div key={item.id} className="p-4 space-y-2 border-b border-border last:border-0">
                <div className="flex justify-between items-start gap-2">
                  <p className="font-semibold text-foreground text-sm">{item.keyword}</p>
                  <Button variant="ghost" size="sm" onClick={() => handleSaveKeyword(item.id)}>
                    {savedKeywordIds.has(item.id) ? <BookmarkCheck className="w-4 h-4 text-indigo-400" /> : <Bookmark className="w-4 h-4" />}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {(displayLabel(item) || locationLabel) && (
                    <Badge variant="outline" className="text-[10px]">{displayLabel(item) ?? locationLabel}</Badge>
                  )}
                  <span>{item.searchVolume.toLocaleString()} vol</span>
                  <span>${(item.cpc ?? 0).toFixed(2)} CPC</span>
                  <CompetitionBadge level={item.competition} />
                </div>
                <TrendSparkline data={item.trend} color="#6366f1" height={24} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination + Items per page */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-4">
        <div className="flex items-center gap-4">
          <p className="text-sm text-muted-foreground">
            Showing {(currentPage - 1) * itemsPerPage + 1} to{' '}
            {Math.min(currentPage * itemsPerPage, filteredData.length)} of{' '}
            {filteredData.length} keywords
          </p>
          <select
            value={itemsPerPage}
            onChange={(e) => {
              setItemsPerPage(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="h-8 rounded-md border border-border bg-secondary px-2 text-sm text-foreground"
          >
            {ITEMS_PER_PAGE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n} per page
              </option>
            ))}
          </select>
        </div>

        {totalPages > 1 && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="border-border hover:bg-secondary disabled:opacity-50"
            >
              Previous
            </Button>

            <div className="flex items-center gap-1">
              {totalPages <= 7
                ? Array.from({ length: totalPages }).map((_, i) => (
                    <Button
                      key={i + 1}
                      variant={currentPage === i + 1 ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setCurrentPage(i + 1)}
                      className={
                        currentPage === i + 1
                          ? 'bg-indigo-600 hover:bg-indigo-700 border-0 min-w-[32px]'
                          : 'border-border hover:bg-secondary min-w-[32px]'
                      }
                    >
                      {i + 1}
                    </Button>
                  ))
                : (() => {
                    const pages: (number | 'ellipsis')[] = []
                    if (currentPage <= 3) {
                      pages.push(1, 2, 3, 4, 'ellipsis', totalPages)
                    } else if (currentPage >= totalPages - 2) {
                      pages.push(1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages)
                    } else {
                      pages.push(1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages)
                    }
                    return pages.map((p, i) =>
                      p === 'ellipsis' ? (
                        <span key={`e-${i}`} className="px-1 text-muted-foreground">…</span>
                      ) : (
                        <Button
                          key={p}
                          variant={currentPage === p ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setCurrentPage(p)}
                          className={
                            currentPage === p
                              ? 'bg-indigo-600 hover:bg-indigo-700 border-0 min-w-[32px]'
                              : 'border-border hover:bg-secondary min-w-[32px]'
                          }
                        >
                          {p}
                        </Button>
                      )
                    )
                  })()}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="border-border hover:bg-secondary disabled:opacity-50"
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
