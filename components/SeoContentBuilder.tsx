'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  Copy,
  RefreshCw,
  FileText,
  FileSpreadsheet,
  Sparkles,
  Trash2,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { KeywordRow } from '@/components/KeywordDataTable';

/** Part 1 keyword research data - passed from main dashboard */
export interface SeoContentBuilderPart1Data {
  keywords?: KeywordRow[];
  seedKeywords?: string[];
  locationLabel?: string;
  languageCode?: string;
  totalKeywordsFound?: number;
}

// Placeholder sample keywords (fallback when no Part 1 data)
const SAMPLE_KEYWORDS = [
  { id: '1', keyword: 'sri lanka tour packages', volume: 12400, intent: 'Transactional', difficulty: 42, cpc: 2.84, selected: true },
  { id: '2', keyword: 'best sri lanka tours', volume: 8900, intent: 'Informational', difficulty: 38, cpc: 2.12, selected: true },
  { id: '3', keyword: 'sri lanka travel guide', volume: 6200, intent: 'Informational', difficulty: 35, cpc: 1.45, selected: true },
  { id: '4', keyword: 'sri lanka luxury tours', volume: 5400, intent: 'Transactional', difficulty: 48, cpc: 3.20, selected: false },
  { id: '5', keyword: 'sri lanka wildlife safari', volume: 4100, intent: 'Transactional', difficulty: 52, cpc: 2.95, selected: true },
  { id: '6', keyword: 'kandy to ella train', volume: 3800, intent: 'Informational', difficulty: 28, cpc: 0.85, selected: true },
  { id: '7', keyword: 'sri lanka honeymoon packages', volume: 3200, intent: 'Transactional', difficulty: 45, cpc: 3.50, selected: false },
  { id: '8', keyword: 'sigiriya rock tour', volume: 2900, intent: 'Informational', difficulty: 32, cpc: 1.25, selected: true },
  { id: '9', keyword: 'sri lanka beach resorts', volume: 2600, intent: 'Commercial', difficulty: 55, cpc: 2.40, selected: true },
  { id: '10', keyword: 'ella sri lanka things to do', volume: 2100, intent: 'Informational', difficulty: 30, cpc: 1.10, selected: true },
];

// Placeholder output type options
const OUTPUT_TYPES = [
  'Blog Titles',
  'Blog Outlines',
  'Blog Briefs',
  'Listing Page Titles',
  'Listing Meta Descriptions',
  'Main SEO Page Content',
  'FAQ Ideas',
  'Semantic / Supporting Keywords',
  'Internal Linking Ideas',
  'Category / Things To Do Ideas',
];

// Placeholder tab content samples
const BLOG_IDEAS_SAMPLE = `• 10 Best Sri Lanka Tour Packages for Every Budget (2024)
• Ultimate Sri Lanka Travel Guide: Everything You Need to Know
• Sri Lanka Wildlife Safari: Top 5 Experiences
• Kandy to Ella Train Journey: A Complete Guide
• Sri Lanka Honeymoon: 7-Day Romantic Itinerary`;

const BLOG_OUTLINES_SAMPLE = `**Sri Lanka Tour Packages: Complete Guide**
1. Introduction: Why visit Sri Lanka
2. Types of tour packages (budget, mid-range, luxury)
3. Best regions and routes
4. Seasonal considerations
5. Top 10 tour operators
6. FAQ
7. Conclusion + CTA`;

const LISTING_SEO_SAMPLE = `**Title:** Best Sri Lanka Tour Packages 2024 | Compare & Book
**Meta:** Discover curated Sri Lanka tour packages. Compare prices, read reviews, and book the perfect itinerary. From cultural trails to beach getaways.`;

const FAQ_SAMPLE = `Q: How many days do I need for a Sri Lanka tour?
A: 7–10 days is ideal for a first visit covering cultural triangle and south coast.

Q: Is Sri Lanka safe for tourists?
A: Yes, Sri Lanka is considered safe with normal travel precautions.`;

const KEYWORDS_SAMPLE = `primary: sri lanka tour packages, sri lanka tours
supporting: sri lanka travel, sri lanka itinerary
long-tail: best sri lanka tour packages for families
semantic: ceylon tours, lanka travel guide`;

const DIFF_MAP = { Low: 28, Medium: 52, High: 78 } as const;

function mapPart1ToKeyword(r: KeywordRow, selected: boolean) {
  return {
    id: r.id,
    keyword: r.keyword,
    volume: r.searchVolume,
    intent: 'Informational' as const,
    difficulty: DIFF_MAP[r.competition] ?? 50,
    cpc: r.cpc,
    selected,
  };
}

export function SeoContentBuilder({ part1Data }: { part1Data?: SeoContentBuilderPart1Data }) {
  const part1Keywords = part1Data?.keywords;
  const part1KeywordList = useMemo(() => {
    if (!part1Keywords?.length) return SAMPLE_KEYWORDS;
    // Part 1 already sends filtered top 50 - use all 50, auto-select best 25 (top 25 by volume)
    return part1Keywords
      .sort((a, b) => b.searchVolume - a.searchVolume)
      .map((r, i) => mapPart1ToKeyword(r, i < 25));
  }, [part1Keywords]);

  const [keywords, setKeywords] = useState(part1KeywordList);
  const [selectedOutputTypes, setSelectedOutputTypes] = useState<Set<string>>(
    new Set(['Blog Titles', 'Blog Outlines', 'Listing Page Titles'])
  );
  const [activeTab, setActiveTab] = useState('blog-ideas');

  useEffect(() => {
    setKeywords(part1KeywordList);
  }, [part1KeywordList]);

  const toggleKeyword = (id: string) => {
    setKeywords((prev) =>
      prev.map((k) => (k.id === id ? { ...k, selected: !k.selected } : k))
    );
  };

  const toggleOutputType = (type: string) => {
    setSelectedOutputTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  const handleGenerate = () => {
    // Placeholder - no backend
  };

  const handleClearSelection = () => {
    setSelectedOutputTypes(new Set());
  };

  const handleCopy = () => {
    // Placeholder
  };

  const handleRegenerate = () => {
    // Placeholder
  };

  return (
    <section className="mt-12">
      <div className="border border-border/70 bg-card/70 backdrop-blur-md rounded-2xl shadow-lg overflow-hidden">
        {/* 1. Section Header Card */}
        <div className="border-b border-border/50 bg-gradient-to-r from-primary/5 via-transparent to-violet-500/5 px-4 py-4 lg:px-6 lg:py-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Part 3: SEO Content Builder
              </h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-2xl">
                Top researched keywords වලින් blog ideas, listing page SEO, metadata, FAQ, සහ website SEO assets generate කරන්න.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-[10px] font-medium text-primary">
                Source: Part 1 Keywords
              </span>
              <span className="inline-flex items-center rounded-full border border-violet-500/40 bg-violet-500/10 px-2.5 py-0.5 text-[10px] font-medium text-violet-300">
                Mode: SEO Planning
              </span>
            </div>
          </div>
        </div>

        <div className="p-4 lg:p-6 space-y-6">
          {/* 2. Source Summary Card - uses Part 1 data when available */}
          <div className="rounded-xl border border-border/70 bg-secondary/30 backdrop-blur-sm px-4 py-3 shadow-sm">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
              <div>
                <p className="text-muted-foreground mb-0.5">Seed Keyword</p>
                <p className="font-medium text-foreground truncate">
                  {part1Data?.seedKeywords?.length ? part1Data.seedKeywords.join(', ') : '—'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground mb-0.5">Location</p>
                <p className="font-medium text-foreground">{part1Data?.locationLabel ?? '—'}</p>
              </div>
              <div>
                <p className="text-muted-foreground mb-0.5">Language</p>
                <p className="font-medium text-foreground">{part1Data?.languageCode ?? 'en'}</p>
              </div>
              <div>
                <p className="text-muted-foreground mb-0.5">Total Keywords Found</p>
                <p className="font-medium text-foreground">
                  {part1Data?.totalKeywordsFound != null ? part1Data.totalKeywordsFound.toLocaleString() : '—'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground mb-0.5">Selected Top Keywords</p>
                <p className="font-medium text-primary">
                  {keywords.filter((k) => k.selected).length}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground mb-0.5">Last Updated</p>
                <p className="font-medium text-foreground">
                  {part1Data?.keywords?.length ? new Date().toLocaleDateString() : '—'}
                </p>
              </div>
            </div>
          </div>

          {/* 3 & 4. Top Keywords Panel + Site Context Panel - Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Keywords Panel */}
            <div className="rounded-xl border border-border/70 bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
              <div className="border-b border-border/50 px-4 py-3 bg-secondary/20">
                <h4 className="text-sm font-semibold text-foreground">
                  Top Selected Keywords
                </h4>
              </div>
              <div className="max-h-64 overflow-y-auto">
                <div className="divide-y divide-border/50">
                  {keywords.map((k) => (
                    <div
                      key={k.id}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-secondary/20 transition-colors"
                    >
                      <Checkbox
                        checked={k.selected}
                        onCheckedChange={() => toggleKeyword(k.id)}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {k.keyword}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          Vol: {k.volume.toLocaleString()} · Intent: {k.intent} · Diff: {k.difficulty} · CPC: ${k.cpc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Site Context Panel */}
            <div className="rounded-xl border border-border/70 bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
              <div className="border-b border-border/50 px-4 py-3 bg-secondary/20">
                <h4 className="text-sm font-semibold text-foreground">
                  Website Context
                </h4>
              </div>
              <div className="p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-muted-foreground block mb-1">Website Name</label>
                    <Input placeholder="e.g. Lanka Adventures" className="h-8 text-xs" />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground block mb-1">Website URL</label>
                    <Input placeholder="https://example.com" className="h-8 text-xs" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground block mb-1">Business Type</label>
                  <Input placeholder="e.g. Travel Agency, Tour Operator" className="h-8 text-xs" />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground block mb-1">Target Audience</label>
                  <Input placeholder="e.g. Solo travelers, couples, families" className="h-8 text-xs" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-muted-foreground block mb-1">Primary Location</label>
                    <Input placeholder="Sri Lanka" className="h-8 text-xs" />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground block mb-1">Secondary Locations</label>
                    <Input placeholder="Maldives, India" className="h-8 text-xs" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-muted-foreground block mb-1">Tone of Voice</label>
                    <select className="h-8 w-full rounded-md border border-input bg-input/30 px-3 text-xs text-foreground">
                      <option>Professional</option>
                      <option>Friendly</option>
                      <option>Adventurous</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground block mb-1">Content Style</label>
                    <select className="h-8 w-full rounded-md border border-input bg-input/30 px-3 text-xs text-foreground">
                      <option>Informative</option>
                      <option>Inspirational</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 5. Output Type Selection Card */}
          <div className="rounded-xl border border-border/70 bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
            <div className="border-b border-border/50 px-4 py-3 bg-secondary/20">
              <h4 className="text-sm font-semibold text-foreground">
                SEO Output Types
              </h4>
            </div>
            <div className="p-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {OUTPUT_TYPES.map((type) => {
                  const selected = selectedOutputTypes.has(type);
                  return (
                    <div
                      key={type}
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleOutputType(type)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleOutputType(type);
                        }
                      }}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-all cursor-pointer ${
                        selected
                          ? 'border-primary/60 bg-primary/15 text-primary shadow-sm'
                          : 'border-border/70 bg-secondary/30 text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-foreground'
                      }`}
                    >
                      <div
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border ${
                          selected
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-input bg-transparent'
                        }`}
                      >
                        {selected && <Check className="size-2.5" />}
                      </div>
                      <span className="truncate">{type}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 6. Action Bar */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="sm"
              onClick={handleGenerate}
              className="h-9 px-4 text-xs bg-gradient-to-r from-primary to-violet-500 hover:from-primary/90 hover:to-violet-500/90 text-white border-0 shadow-[0_0_15px_rgba(99,102,241,0.3)]"
            >
              <Sparkles className="size-3.5" />
              Generate SEO Assets
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleClearSelection}
              className="h-9 px-3 text-xs"
            >
              <Trash2 className="size-3.5" />
              Clear Selection
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-9 px-3 text-xs"
            >
              <FileText className="size-3.5" />
              Export TXT
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-9 px-3 text-xs"
            >
              <FileSpreadsheet className="size-3.5" />
              Export CSV
            </Button>
          </div>

          {/* 7. Results Section */}
          <div className="rounded-xl border border-border/70 bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
            <div className="border-b border-border/50 px-4 py-3 bg-secondary/20 flex items-center justify-between">
              <h4 className="text-sm font-semibold text-foreground">
                Generated SEO Assets
              </h4>
            </div>
            <div className="p-4">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="w-full flex flex-nowrap justify-start h-auto gap-1 bg-transparent border-b border-border/50 rounded-none mb-4 overflow-x-auto pb-px">
                  <TabsTrigger value="blog-ideas" className="text-xs data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                    Blog Ideas
                  </TabsTrigger>
                  <TabsTrigger value="blog-outlines" className="text-xs data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                    Blog Outlines
                  </TabsTrigger>
                  <TabsTrigger value="listing-seo" className="text-xs data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                    Listing SEO
                  </TabsTrigger>
                  <TabsTrigger value="faq" className="text-xs data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                    FAQ
                  </TabsTrigger>
                  <TabsTrigger value="keywords" className="text-xs data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                    Keywords
                  </TabsTrigger>
                  <TabsTrigger value="export-view" className="text-xs data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                    Export View
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="blog-ideas" className="mt-0">
                  <ResultTabContent
                    content={BLOG_IDEAS_SAMPLE}
                    emptyMessage="Generate blog ideas from your selected keywords."
                    onCopy={handleCopy}
                    onRegenerate={handleRegenerate}
                  />
                </TabsContent>
                <TabsContent value="blog-outlines" className="mt-0">
                  <ResultTabContent
                    content={BLOG_OUTLINES_SAMPLE}
                    emptyMessage="Generate blog outlines for your content plan."
                    onCopy={handleCopy}
                    onRegenerate={handleRegenerate}
                  />
                </TabsContent>
                <TabsContent value="listing-seo" className="mt-0">
                  <ResultTabContent
                    content={LISTING_SEO_SAMPLE}
                    emptyMessage="Generate listing page titles and meta descriptions."
                    onCopy={handleCopy}
                    onRegenerate={handleRegenerate}
                  />
                </TabsContent>
                <TabsContent value="faq" className="mt-0">
                  <ResultTabContent
                    content={FAQ_SAMPLE}
                    emptyMessage="Generate FAQ ideas for your pages."
                    onCopy={handleCopy}
                    onRegenerate={handleRegenerate}
                  />
                </TabsContent>
                <TabsContent value="keywords" className="mt-0">
                  <ResultTabContent
                    content={KEYWORDS_SAMPLE}
                    emptyMessage="Generate semantic and supporting keywords."
                    onCopy={handleCopy}
                    onRegenerate={handleRegenerate}
                  />
                </TabsContent>
                <TabsContent value="export-view" className="mt-0">
                  <ResultTabContent
                    content="All generated assets combined for export."
                    emptyMessage="Export your SEO assets in TXT or CSV format."
                    onCopy={handleCopy}
                    onRegenerate={handleRegenerate}
                  />
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ResultTabContent({
  content,
  emptyMessage,
  onCopy,
  onRegenerate,
}: {
  content: string;
  emptyMessage: string;
  onCopy: () => void;
  onRegenerate: () => void;
}) {
  const hasContent = content.trim().length > 0;
  return (
    <div className="rounded-lg border border-border/50 bg-secondary/20 min-h-[140px]">
      <div className="flex items-center justify-end gap-2 p-2 border-b border-border/50">
        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onCopy}>
          <Copy className="size-3.5" />
          Copy
        </Button>
        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onRegenerate}>
          <RefreshCw className="size-3.5" />
          Regenerate
        </Button>
      </div>
      <div className="p-4">
        {hasContent ? (
          <pre className="text-xs text-foreground/90 whitespace-pre-wrap font-sans leading-relaxed">
            {content}
          </pre>
        ) : (
          <p className="text-xs text-muted-foreground italic">{emptyMessage}</p>
        )}
      </div>
    </div>
  );
}
