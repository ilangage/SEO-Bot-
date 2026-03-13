'use client';

import { useState } from 'react';
import {
  Download,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  BookmarkCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import type { KeywordRow } from '@/components/KeywordDataTable';

interface FilterSidebarProps {
  volumeMin?: number;
  volumeMax?: number;
  competitionLevels?: string[];
  savedKeywords?: KeywordRow[];
  onVolumeRangeChange?: (min: number, max: number) => void;
  onCompetitionChange?: (levels: string[]) => void;
  onExport?: () => void;
  onExportTop50?: () => void;
}

export function FilterSidebar({
  volumeMin: controlledMin = 100,
  volumeMax: controlledMax = 50000,
  competitionLevels: controlledCompetition = ['Low', 'Medium', 'High'],
  onVolumeRangeChange,
  onCompetitionChange,
  onExport,
  onExportTop50,
  savedKeywords = [],
}: FilterSidebarProps) {
  const volumeMin = controlledMin;
  const [savedExpanded, setSavedExpanded] = useState(false);
  const volumeMax = controlledMax;
  const selectedCompetition = controlledCompetition;
  const [expandedSections, setExpandedSections] = useState({
    volume: true,
    competition: true,
  });

  const toggleSection = (section: 'volume' | 'competition') => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleCompetitionChange = (level: string) => {
    const updated = selectedCompetition.includes(level)
      ? selectedCompetition.filter((c) => c !== level)
      : [...selectedCompetition, level];
    if (updated.length > 0) onCompetitionChange?.(updated);
  };

  const clampVolume = (min: number, max: number) => {
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    onVolumeRangeChange?.(lo, hi);
  };

  const handleExport = () => {
    onExport?.();
  };

  const handleExportTop50 = () => {
    onExportTop50?.();
  };

  const competitionLevels = [
    { label: 'Low', color: 'text-emerald-400' },
    { label: 'Medium', color: 'text-amber-400' },
    { label: 'High', color: 'text-red-400' },
  ];

  return (
    <div className="w-full lg:w-72 flex flex-col gap-4">
      {/* Search Volume Filter */}
      <div className="bg-card border border-border rounded-lg p-6 space-y-4">
        <button
          onClick={() => toggleSection('volume')}
          className="flex items-center justify-between w-full text-foreground font-semibold hover:text-accent transition-colors"
        >
          <span>Search Volume</span>
          {expandedSections.volume ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>

        {expandedSections.volume && (
          <div>
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Min: {volumeMin.toLocaleString()}</span>
              <span>Max: {volumeMax.toLocaleString()}</span>
            </div>
            <div className="relative h-8 flex items-center">
              <div
                className="absolute left-0 right-0 h-2 bg-secondary rounded-lg"
                style={{ top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="range"
                min="0"
                max="50000"
                step="100"
                value={volumeMin}
                onChange={(e) => clampVolume(parseInt(e.target.value), volumeMax)}
                className="absolute left-0 right-0 w-full h-8 m-0 p-0 bg-transparent appearance-none [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-indigo-600 [&::-webkit-slider-thumb]:cursor-grab [&::-moz-range-track]:bg-transparent [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-indigo-600 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:border-0"
              />
              <input
                type="range"
                min="0"
                max="50000"
                step="100"
                value={volumeMax}
                onChange={(e) => clampVolume(volumeMin, parseInt(e.target.value))}
                className="absolute left-0 right-0 w-full h-8 m-0 p-0 bg-transparent appearance-none [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-indigo-600 [&::-webkit-slider-thumb]:cursor-grab [&::-moz-range-track]:bg-transparent [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-indigo-600 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:border-0"
              />
            </div>
          </div>
        )}
      </div>

      {/* Competition Filter */}
      <div className="bg-card border border-border rounded-lg p-6 space-y-4">
        <button
          onClick={() => toggleSection('competition')}
          className="flex items-center justify-between w-full text-foreground font-semibold hover:text-accent transition-colors"
        >
          <span>Competition Level</span>
          {expandedSections.competition ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>

        {expandedSections.competition && (
          <div className="space-y-3">
            {competitionLevels.map((level) => (
              <label
                key={level.label}
                className="flex items-center gap-3 cursor-pointer group"
              >
                <Checkbox
                  checked={selectedCompetition.includes(level.label)}
                  onCheckedChange={() => handleCompetitionChange(level.label)}
                  className="border-border bg-secondary accent-indigo-600"
                />
                <span className="text-sm text-foreground group-hover:text-accent transition-colors">
                  {level.label}
                </span>
                <span className={`text-sm font-semibold ml-auto ${level.color}`}>
                  ●
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Saved Keywords */}
      {savedKeywords.length > 0 && (
        <div className="bg-card border border-border rounded-lg p-6 space-y-4">
          <button
            onClick={() => setSavedExpanded(!savedExpanded)}
            className="flex items-center justify-between w-full text-foreground font-semibold hover:text-accent transition-colors"
          >
            <span className="flex items-center gap-2">
              <BookmarkCheck className="w-4 h-4 text-indigo-400" />
              Saved ({savedKeywords.length})
            </span>
            {savedExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {savedExpanded && (
            <div className="max-h-40 overflow-y-auto space-y-1 text-sm">
              {savedKeywords.slice(0, 20).map((r) => (
                <div key={r.id} className="truncate text-muted-foreground py-0.5" title={r.keyword}>
                  {r.keyword}
                  {r.locationLabel && (
                    <span className="ml-1 text-xs opacity-70">({r.locationLabel})</span>
                  )}
                </div>
              ))}
              {savedKeywords.length > 20 && (
                <p className="text-xs text-muted-foreground pt-1">+{savedKeywords.length - 20} more</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Export Buttons */}
      <div className="flex flex-col gap-2">
        <Button
          onClick={handleExportTop50}
          className="w-full gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white border-0 py-5"
        >
          <TrendingUp className="w-4 h-4" />
          Top 50 Keywords (CSV)
        </Button>
        <Button
          onClick={handleExport}
          className="w-full gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white border-0 py-5"
        >
          <Download className="w-4 h-4" />
          Export to CSV (All)
        </Button>
      </div>
    </div>
  );
}
