'use client';

import { useState, useMemo } from 'react';
import {
  Search,
  Target,
  Ban,
  Globe,
  ChevronUp,
  ChevronDown,
  RefreshCw,
  X,
  Download,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { KeywordRow } from '@/components/KeywordDataTable';

// Keywords containing these words indicate high commercial intent
const HIGH_INTENT_PATTERNS = /\b(book|packages|agency|tours)\b/i;

// Negative keywords for travel/business ads (budget-saving exclusions)
const NEGATIVE_KEYWORDS = ['jobs', 'free', 'salary', 'vacancy'];

// Theme patterns for Ad Group clustering (order matters: first match wins)
const AD_GROUP_THEMES = [
  { name: 'Luxury Tours', patterns: /\b(luxury|5\s*star|premium|resort|villa|boutique)\b/i },
  { name: 'Adventure Travel', patterns: /\b(adventure|hiking|trekking|safari|wildlife|whale|elephant)\b/i },
  { name: 'Cultural Packages', patterns: /\b(cultural|temple|heritage|ruins|kandy|sigiriya|ancient|historical)\b/i },
  { name: 'Beach & Honeymoon', patterns: /\b(beach|coastal|honeymoon|coast)\b/i },
  { name: 'General Travel', patterns: /./ },
];

interface AdGroupRow {
  id: string;
  suggestedName: string;
  primaryKeywords: string;
  estMonthlyReach: string;
  recommendedMaxCpc: string;
}

function formatReach(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toString();
}

function truncateByWords(text: string, max: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  const words = trimmed.split(/\s+/);
  const kept: string[] = [];
  for (const word of words) {
    const tentative = kept.length === 0 ? word : `${kept.join(' ')} ${word}`;
    if (tentative.length > max) break;
    kept.push(word);
  }
  if (kept.length === 0) {
    return trimmed.slice(0, max).trim();
  }
  return kept.join(' ');
}

function buildAdGroups(keywords: KeywordRow[]): AdGroupRow[] {
  const byTheme: Record<string, KeywordRow[]> = {};
  for (const theme of AD_GROUP_THEMES) {
    byTheme[theme.name] = [];
  }

  for (const kw of keywords) {
    const k = kw.keyword.toLowerCase();
    for (const theme of AD_GROUP_THEMES) {
      if (theme.patterns.test(k)) {
        byTheme[theme.name].push(kw);
        break;
      }
    }
  }

  const rows: AdGroupRow[] = [];
  let id = 1;
  for (const theme of AD_GROUP_THEMES) {
    const list = byTheme[theme.name];
    if (list.length === 0) continue;

    // Dedupe by keyword (same keyword can appear for multiple locations)
    const byKw = new Map<string, { display: string; vol: number; cpcSum: number; count: number }>();
    for (const r of list) {
      const key = r.keyword.toLowerCase();
      const cur = byKw.get(key);
      if (cur) {
        cur.vol += r.searchVolume;
        cur.cpcSum += r.cpc;
        cur.count += 1;
      } else {
        byKw.set(key, { display: r.keyword, vol: r.searchVolume, cpcSum: r.cpc, count: 1 });
      }
    }
    const merged = [...byKw.values()].sort((a, b) => b.vol - a.vol).slice(0, 5);
    const topKeywords = merged.map((x) => x.display);
    const totalReach = [...byKw.values()].reduce((s, x) => s + x.vol, 0);
    const totalCpcSum = [...byKw.values()].reduce((s, x) => s + x.cpcSum, 0);
    const totalCount = [...byKw.values()].reduce((s, x) => s + x.count, 0);
    const avgCpc = totalCount > 0 ? totalCpcSum / totalCount : 0;

    rows.push({
      id: String(id++),
      suggestedName: theme.name,
      primaryKeywords: topKeywords.join(', '),
      estMonthlyReach: formatReach(totalReach),
      recommendedMaxCpc: `$${avgCpc.toFixed(2)}`,
    });
  }
  return rows;
}

interface AudienceBuilderProps {
  keywords?: KeywordRow[];
  competitorDomains?: string[];
  locationNames?: string[];
  aiStrategy?: {
    ad_group_name: string;
    headlines: string[];
    descriptions: string[];
    negative_keywords: string[];
  } | null;
  aiLoading?: boolean;
  aiError?: string | null;
}

export function AudienceBuilder({
  keywords = [],
  competitorDomains = [],
  locationNames = [],
  aiStrategy = null,
  aiLoading = false,
  aiError = null,
}: AudienceBuilderProps) {
  const [competitorUrls, setCompetitorUrls] = useState('');
  const [loadedDomains, setLoadedDomains] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [adGroupsExpanded, setAdGroupsExpanded] = useState(true);
  const [dailyBudget, setDailyBudget] = useState<string>('50');

  const hasKeywordData = keywords.length > 0;
  const hasAI = !!aiStrategy;

  const highIntentKeywords = useMemo(() => {
    if (hasAI && aiStrategy.headlines.length > 0) {
      return aiStrategy.headlines;
    }
    if (!hasKeywordData) return [];
    const seen = new Set<string>();
    return keywords
      .filter((r) => HIGH_INTENT_PATTERNS.test(r.keyword))
      .sort((a, b) => b.searchVolume - a.searchVolume)
      .map((r) => r.keyword)
      .filter((kw) => {
        const k = kw.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
  }, [keywords, hasKeywordData]);

  const adGroups = useMemo(() => {
    if (hasAI && hasKeywordData) {
      // Single AI-driven ad group using aggregated metrics from keywords
      const totalReach = keywords.reduce((s, r) => s + r.searchVolume, 0);
      const totalCpc = keywords.reduce((s, r) => s + r.cpc, 0);
      const avgCpc = keywords.length > 0 ? totalCpc / keywords.length : 0;

      const byKw = new Map<string, { display: string; vol: number }>();
      for (const r of keywords) {
        const key = r.keyword.toLowerCase();
        const cur = byKw.get(key);
        if (!cur || r.searchVolume > cur.vol) {
          byKw.set(key, { display: r.keyword, vol: r.searchVolume });
        }
      }
      const primary = [...byKw.values()]
        .sort((a, b) => b.vol - a.vol)
        .slice(0, 5)
        .map((x) => x.display)
        .join(', ');

      return [
        {
          id: 'ai-1',
          suggestedName: aiStrategy.ad_group_name || 'Sri Lanka Travel - Core',
          primaryKeywords: primary,
          estMonthlyReach: formatReach(totalReach),
          recommendedMaxCpc: `$${avgCpc.toFixed(2)}`,
        },
      ];
    }
    if (!hasKeywordData) return [];
    return buildAdGroups(keywords);
  }, [keywords, hasKeywordData]);

  const avgCpc = useMemo(() => {
    if (!hasKeywordData) return 1;
    let sum = 0;
    let count = 0;
    for (const r of keywords) {
      const c = r.cpc > 0 ? r.cpc : 0;
      if (c > 0) {
        sum += c;
        count += 1;
      }
    }
    if (count === 0) return 1;
    return sum / count;
  }, [keywords, hasKeywordData]);

  const performanceSimulation = useMemo(() => {
    const budget = parseFloat(dailyBudget) || 0;
    if (!hasKeywordData || budget <= 0) {
      return {
        clicks: 0,
        monthlyReach: 0,
        tips: [] as string[],
      };
    }
    const clicks = avgCpc > 0 ? budget / avgCpc : 0;
    const monthlyClicks = clicks * 30;
    const monthlyReach = Math.round(monthlyClicks * 3); // rough multiplier

    const tips: string[] = [];
    if (avgCpc < 1) {
      tips.push('CPC is relatively low; consider testing a slightly higher bid to capture more volume.');
    } else if (avgCpc > 4) {
      tips.push('CPC is high; prioritize BOFU booking keywords and pause weak performers.');
    }
    if (clicks < 10) {
      tips.push('Daily budget is likely to produce fewer than 10 clicks; consider increasing budget or focusing fewer keywords.');
    } else if (clicks > 100) {
      tips.push('High expected clicks; you can test lower bids or add more negatives to maintain quality.');
    }

    return {
      clicks,
      monthlyReach,
      tips,
    };
  }, [dailyBudget, avgCpc, hasKeywordData, keywords]);

  const handleLoadFromKeywordResearch = () => {
    if (competitorDomains.length === 0) return;
    setLoadedDomains([...competitorDomains]);
    setCompetitorUrls(competitorDomains.join(', '));
  };

  const removeDomainTag = (domain: string) => {
    const next = loadedDomains.filter((d) => d !== domain);
    setLoadedDomains(next);
    setCompetitorUrls(next.join(', '));
  };

  const handleAnalyze = () => {
    setIsAnalyzing(true);
    setTimeout(() => setIsAnalyzing(false), 1500);
  };

  const handleDownloadGoogleAdsCsv = () => {
    if (!hasKeywordData || !aiStrategy) return;

    // Build per-keyword CPC map (use highest CPC if duplicates)
    const byKw = new Map<string, { display: string; cpc: number }>();
    for (const r of keywords) {
      const key = r.keyword.toLowerCase();
      const existing = byKw.get(key);
      if (!existing || r.cpc > existing.cpc) {
        byKw.set(key, { display: r.keyword, cpc: r.cpc });
      }
    }

    const rows: string[] = [];
    const header = [
      'Campaign',
      'Ad Group',
      'Keyword',
      'Match Type',
      'Headline 1',
      'Headline 2',
      'Headline 3',
      'Description 1',
      'Description 2',
      'Final URL',
      'Max CPC',
    ];

    const escapeCell = (value: string) =>
      `"${value.replace(/"/g, '""')}"`;

    const campaign = 'SL_Travel_Campaign_2026';
    const adGroup = aiStrategy.ad_group_name || 'Sri Lanka Travel - Core';
    const matchType = 'Phrase';
    const finalUrl = 'https://theavytours.com/';

    const h1 = truncateByWords(aiStrategy.headlines[0] ?? '', 30);
    const h2 = truncateByWords(aiStrategy.headlines[1] ?? '', 30);
    const h3 = truncateByWords(aiStrategy.headlines[2] ?? '', 30);
    const d1 = truncateByWords(aiStrategy.descriptions[0] ?? '', 90);
    const d2 = truncateByWords(aiStrategy.descriptions[1] ?? '', 90);

    rows.push(header.map(escapeCell).join(','));

    for (const { display, cpc } of byKw.values()) {
      const keyword = display;
      const maxCpc = cpc > 0 ? cpc.toFixed(2) : '0.50';
      const data = [
        campaign,
        adGroup,
        keyword,
        matchType,
        h1,
        h2,
        h3,
        d1,
        d2,
        finalUrl,
        maxCpc,
      ];
      rows.push(data.map((cell) => escapeCell(cell)).join(','));
    }

    const csv = rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'google-ads-bulk-upload.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadOptimizedCampaignCsv = async () => {
    if (!hasKeywordData) return;

    // Pick top 10–15 high-intent keywords (tours, packages, booking, etc.)
    const intentPattern = /\b(tour|tours|package|packages|book|booking)\b/i;
    const dedup = new Map<string, KeywordRow>();
    for (const row of keywords) {
      if (!intentPattern.test(row.keyword)) continue;
      const key = row.keyword.toLowerCase();
      const existing = dedup.get(key);
      if (!existing || row.searchVolume > existing.searchVolume) {
        dedup.set(key, row);
      }
    }
    const ranked = [...dedup.values()].sort(
      (a, b) => b.searchVolume - a.searchVolume
    );
    const selected = ranked.slice(0, 15);
    if (selected.length === 0) return;

    // Call optimized OpenAI endpoint
    let optimized: {
      luxury: OptimizedGroup;
      adventure: OptimizedGroup;
    };
    try {
      const res = await fetch('/api/audience/optimized', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keywords: selected.map((r) => r.keyword) }),
      });
      const json = await res.json();
      if (!res.ok || json.error) {
        throw new Error(json.error ?? 'Failed to generate optimized strategy');
      }
      optimized = json as {
        luxury: OptimizedGroup;
        adventure: OptimizedGroup;
      };
    } catch {
      return;
    }

    // Map keywords into two ad groups based on simple themes
    const luxuryKeywords: KeywordRow[] = [];
    const adventureKeywords: KeywordRow[] = [];
    for (const row of selected) {
      const k = row.keyword.toLowerCase();
      if (/\b(luxury|5\s*star|premium|resort|villa|boutique)\b/.test(k)) {
        luxuryKeywords.push(row);
      } else if (/\b(adventure|hiking|trekking|safari|wildlife|whale|elephant)\b/.test(k)) {
        adventureKeywords.push(row);
      } else {
        // Default: send to both groups
        luxuryKeywords.push(row);
        adventureKeywords.push(row);
      }
    }

    type OutRow = {
      campaign: string;
      adGroup: string;
      keyword: string;
      matchType: string;
      h1: string;
      h2: string;
      h3: string;
      d1: string;
      d2: string;
      finalUrl: string;
      maxCpc: string;
    };

    const rows: OutRow[] = [];
    const campaignName = 'SL_Travel_Campaign_2026_Optimized';
    const matchType = 'Phrase';
    const finalUrl = 'https://theavytours.com/';

    const buildRowsForGroup = (groupName: string, group: OptimizedGroup, list: KeywordRow[]) => {
      const h1 = truncateByWords(group.headlines[0] ?? '', 30);
      const h2 = truncateByWords(group.headlines[1] ?? '', 30);
      const h3 = truncateByWords(group.headlines[2] ?? '', 30);
      const d1 = truncateByWords(group.descriptions[0] ?? '', 90);
      const d2 = truncateByWords(group.descriptions[1] ?? '', 90);

      const byKw = new Map<string, KeywordRow>();
      for (const r of list) {
        const key = r.keyword.toLowerCase();
        const existing = byKw.get(key);
        if (!existing || r.searchVolume > existing.searchVolume) {
          byKw.set(key, r);
        }
      }

      for (const row of byKw.values()) {
        const maxCpc = row.cpc > 0 ? row.cpc.toFixed(2) : '0.50';
        rows.push({
          campaign: campaignName,
          adGroup: groupName,
          keyword: row.keyword,
          matchType,
          h1,
          h2,
          h3,
          d1,
          d2,
          finalUrl,
          maxCpc,
        });
      }
    };

    buildRowsForGroup(
      optimized.luxury.ad_group_name || 'Luxury Seekers',
      optimized.luxury,
      luxuryKeywords
    );
    buildRowsForGroup(
      optimized.adventure.ad_group_name || 'Adventure Travelers',
      optimized.adventure,
      adventureKeywords
    );

    const header = [
      'Campaign Name',
      'Ad Group',
      'Keyword',
      'Match Type',
      'Headline 1',
      'Headline 2',
      'Headline 3',
      'Description 1',
      'Description 2',
      'Final URL',
      'Max CPC',
    ];
    const escapeCell = (value: string) =>
      `"${value.replace(/"/g, '""')}"`;

    const csvLines: string[] = [];
    csvLines.push(header.map(escapeCell).join(','));
    for (const r of rows) {
      const data = [
        r.campaign,
        r.adGroup,
        r.keyword,
        r.matchType,
        r.h1,
        r.h2,
        r.h3,
        r.d1,
        r.d2,
        r.finalUrl,
        r.maxCpc,
      ];
      csvLines.push(data.map(escapeCell).join(','));
    }

    const csv = csvLines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'google-ads-optimized-campaign.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="pt-16 mt-16 border-t-2 border-border">
      {/* Section divider & heading */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-foreground mb-1">
          Part 2: Strategic Audience Builder
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-muted-foreground text-sm">
            Create high-converting Google Ads audiences using competitor data and
            search intent.
          </p>
          {aiLoading && (
            <span className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/40 px-2 py-0.5 rounded-md">
              AI Generating Strategy...
            </span>
          )}
          {aiError && !aiLoading && (
            <span className="text-xs text-amber-300">
              AI strategy unavailable: {aiError}
            </span>
          )}
        </div>
      </div>

      {/* Competitor Analysis Input */}
      <div className="mb-8 space-y-3">
        <label
          htmlFor="competitor-urls"
          className="text-sm font-medium text-foreground block"
        >
          Competitor Domain URLs
        </label>

        {/* Suggested domains from Part 1 */}
        {competitorDomains.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-xs text-muted-foreground">
              From keyword research:
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleLoadFromKeywordResearch}
              className="gap-2 h-8 text-xs border-border hover:bg-emerald-500/10 hover:border-emerald-500/40 hover:text-emerald-400"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Load from Keyword Research
            </Button>
            <div className="flex flex-wrap gap-1.5">
              {competitorDomains.map((d) => (
                <span
                  key={d}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-secondary/70 border border-border text-xs text-muted-foreground"
                >
                  {d}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Loaded domains as tags (removable) */}
        {loadedDomains.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {loadedDomains.map((d) => (
              <span
                key={d}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/40 text-sm text-emerald-200"
              >
                {d}
                <button
                  type="button"
                  onClick={() => removeDomainTag(d)}
                  className="p-0.5 rounded hover:bg-emerald-500/30"
                  aria-label={`Remove ${d}`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              id="competitor-urls"
              type="text"
              placeholder="e.g. tripadvisor.com, lonelyplanet.com or https://www.google.com/search?q=competitorsite.com"
              value={competitorUrls}
              onChange={(e) => setCompetitorUrls(e.target.value)}
              className="pl-10 h-11 rounded-lg bg-secondary text-foreground placeholder:text-muted-foreground border border-border focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </div>
          <Button
            onClick={handleAnalyze}
            disabled={isAnalyzing || !competitorUrls.trim()}
            className="gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white border-0 shrink-0 h-11 px-6 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Target className="w-4 h-4" />
            {isAnalyzing ? 'Analyzing...' : 'Analyze Competitors'}
          </Button>
        </div>
      </div>

      {/* Audience Strategy Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {/* High Intent / AI Headlines */}
        <Card className="border border-border bg-card overflow-hidden rounded-lg transition-all hover:border-accent/50">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                <Target className="w-4 h-4 text-white" />
              </div>
              <CardTitle className="text-base font-semibold text-foreground">
                {hasAI ? 'AI Headlines' : 'High Intent Keywords'}
              </CardTitle>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {hasAI
                ? 'GPT-4o-mini generated ad headlines (≤ 30 chars)'
                : 'Keywords with high commercial value'}
            </p>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {highIntentKeywords.length > 0 ? (
                highIntentKeywords.map((kw, i) => (
                  <div
                    key={i}
                    className="text-sm text-foreground px-2 py-1.5 rounded-md bg-secondary/50 border border-border/50"
                  >
                    {kw}
                  </div>
                ))
              ) : hasKeywordData ? (
                <p className="text-xs text-muted-foreground italic">
                  {hasAI
                    ? 'AI did not return any headlines'
                    : 'No keywords matching "book", "packages", "agency", or "tours"'}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground italic">
                  Run a keyword search in Part 1 to see high-intent keywords
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Negative Keyword Suggestions */}
        <Card className="border border-border bg-card overflow-hidden rounded-lg transition-all hover:border-accent/50">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-rose-500 to-red-600 flex items-center justify-center">
                <Ban className="w-4 h-4 text-white" />
              </div>
              <CardTitle className="text-base font-semibold text-foreground">
                Negative Keywords
              </CardTitle>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Exclude these to save budget
            </p>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
              {hasAI && aiStrategy.negative_keywords.length > 0 ? (
                aiStrategy.negative_keywords.map((kw, i) => (
                  <span
                    key={i}
                    className="text-xs px-2 py-1 rounded-md bg-destructive/10 text-destructive/90 border border-destructive/20"
                  >
                    {kw}
                  </span>
                ))
              ) : hasKeywordData ? (
                NEGATIVE_KEYWORDS.map((kw, i) => (
                  <span
                    key={i}
                    className="text-xs px-2 py-1 rounded-md bg-destructive/10 text-destructive/90 border border-destructive/20"
                  >
                    {kw}
                  </span>
                ))
              ) : (
                <p className="text-xs text-muted-foreground italic">
                  Run a keyword search to see negative keyword suggestions
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Target Demographics */}
        <Card className="border border-border bg-card overflow-hidden rounded-lg transition-all hover:border-accent/50">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                <Globe className="w-4 h-4 text-white" />
              </div>
              <CardTitle className="text-base font-semibold text-foreground">
                Target Demographics
              </CardTitle>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Locations & top-performing languages
            </p>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2 text-sm text-muted-foreground">
              {hasKeywordData && locationNames.length > 0 ? (
                <>
                  <div>
                    <span className="text-foreground font-medium">Locations:</span>{' '}
                    {locationNames.join(', ')}
                  </div>
                  <div>
                    <span className="text-foreground font-medium">Languages:</span>{' '}
                    English (based on your search settings)
                  </div>
                </>
              ) : hasKeywordData ? (
                <p className="text-xs text-muted-foreground italic">
                  Locations will appear based on your Part 1 selection
                </p>
              ) : (
                <p className="text-xs text-muted-foreground italic">
                  Run a keyword search to see target demographics
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Ad Group Planning Table */}
      <div className="border border-border rounded-lg overflow-hidden bg-card">
        <button
          type="button"
          onClick={() => setAdGroupsExpanded(!adGroupsExpanded)}
          className="flex items-center justify-between w-full px-6 py-4 bg-secondary/70 border-b border-border hover:bg-secondary/90 transition-colors text-left"
        >
          <h3 className="font-semibold text-foreground">Ad Group Planning</h3>
          {adGroupsExpanded ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
        </button>

        {adGroupsExpanded && (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50 border-b border-border hover:bg-secondary/50">
                  <TableHead className="font-semibold text-foreground px-6 py-3">
                    Suggested Ad Group Name
                  </TableHead>
                  <TableHead className="font-semibold text-foreground px-6 py-3">
                    Primary Keywords
                  </TableHead>
                  <TableHead className="font-semibold text-foreground px-6 py-3">
                    Est. Monthly Reach
                  </TableHead>
                  <TableHead className="font-semibold text-foreground px-6 py-3">
                    Recommended Max CPC
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hasKeywordData && adGroups.length > 0 ? (
                  adGroups.map((row) => (
                    <TableRow
                      key={row.id}
                      className="border-b border-border hover:bg-secondary/30 transition-colors"
                    >
                      <TableCell className="px-6 py-4 font-medium text-foreground">
                        {row.suggestedName}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-sm text-muted-foreground max-w-xs truncate">
                        {row.primaryKeywords}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-foreground">
                        {row.estMonthlyReach}
                      </TableCell>
                      <TableCell className="px-6 py-4 font-semibold text-emerald-400">
                        {row.recommendedMaxCpc}
                      </TableCell>
                    </TableRow>
                  ))
                ) : hasKeywordData ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="px-6 py-8 text-center text-muted-foreground"
                    >
                      <p>No themed ad groups could be built from these keywords</p>
                      <p className="text-xs mt-1">
                        Try more varied seed keywords (e.g. luxury, adventure, cultural)
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="px-6 py-12 text-center text-muted-foreground"
                    >
                      <Target className="w-10 h-10 mx-auto mb-2 opacity-50" />
                      <p>Run a keyword search in Part 1</p>
                      <p className="text-xs mt-1">
                        Ad group suggestions will appear here
                      </p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Performance Simulator */}
      <div className="mt-6">
        <Card className="border border-border bg-card overflow-hidden rounded-lg transition-all">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base font-semibold text-foreground">
                  Performance Simulator
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Estimate clicks and reach based on your daily budget.
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <div className="sm:w-64 w-full">
                <label className="text-xs font-medium text-muted-foreground mb-1 block">
                  Daily Budget (USD)
                </label>
                <Input
                  type="number"
                  min={0}
                  step={1}
                  value={dailyBudget}
                  onChange={(e) => setDailyBudget(e.target.value)}
                  className="h-9"
                  placeholder="50"
                />
              </div>
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">
                    Est. Daily Clicks
                  </p>
                  <p className="text-lg font-semibold text-foreground">
                    {performanceSimulation.clicks.toFixed(1)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">
                    Est. Monthly Reach
                  </p>
                  <p className="text-lg font-semibold text-foreground">
                    {performanceSimulation.monthlyReach.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">
                    Avg. CPC (USD)
                  </p>
                  <p className="text-lg font-semibold text-foreground">
                    {avgCpc.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
            {performanceSimulation.tips.length > 0 && (
              <div className="border-t border-border pt-3">
                <p className="text-xs font-medium text-muted-foreground mb-1">
                  Suggested Bid Adjustments
                </p>
                <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                  {performanceSimulation.tips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* CSV Downloads */}
      <div className="mt-4 flex flex-col sm:flex-row gap-3 justify-end">
        <Button
          type="button"
          onClick={handleDownloadGoogleAdsCsv}
          disabled={!hasKeywordData || !aiStrategy}
          className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white border-0 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Download className="w-4 h-4" />
          Download Google Ads CSV
        </Button>
        <Button
          type="button"
          onClick={handleDownloadOptimizedCampaignCsv}
          disabled={!hasKeywordData}
          className="gap-2 bg-emerald-700 hover:bg-emerald-800 text-white border-0 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Download className="w-4 h-4" />
          Download Optimized Campaign (CSV)
        </Button>
      </div>
    </section>
  );
}
