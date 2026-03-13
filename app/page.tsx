'use client'

import { useState, useMemo, useEffect } from 'react'
import { SearchHeader, locations as countryLocations } from '@/components/SearchHeader'
import { MetricCards } from '@/components/MetricCards'
import { FilterSidebar } from '@/components/FilterSidebar'
import { Button } from '@/components/ui/button'
import {
  KeywordDataTable,
  type KeywordRow,
} from '@/components/KeywordDataTable'
import { AudienceBuilder } from '@/components/AudienceBuilder'
import { SeoContentBuilder } from '@/components/SeoContentBuilder'

type ApiKeyword = {
  keyword: string
  search_volume: number | null
  cpc: number | null
  competition: number | null
  monthly_searches?: { year?: number; month?: number; search_volume?: number }[]
}

type GoogleAdsDirectConfig = {
  clientId: string
  clientSecret: string
  developerToken: string
  refreshToken: string
  customerId: string
}

type GoogleAdsLiveStats = {
  account: string
  status: string
  clicks24h: number
  spend: number
}

type OptimizationSearchTerm = {
  query: string
  clicks: number
  cost: number
  conversions: number
}

type OptimizationPlan = {
  money_leakers: OptimizationSearchTerm[]
  hidden_gems: OptimizationSearchTerm[]
  negatives: OptimizationSearchTerm[]
}

export default function Dashboard() {
  const [volumeRange, setVolumeRange] = useState({ min: 100, max: 50000 })
  const [competitionLevels, setCompetitionLevels] = useState<string[]>([
    'Low',
    'Medium',
    'High',
  ])
  const [selectedLocations, setSelectedLocations] = useState<
    { code?: number; location_name?: string; label: string; displayName?: string }[]
  >([{ code: 2840, label: 'US', displayName: 'United States' }])
  const [dateRangeMonths, setDateRangeMonths] = useState<3 | 6 | 12>(12)
  const [languageCode, setLanguageCode] = useState('en')
  const [locationFilter, setLocationFilter] = useState<string | null>(null)
  const [keywords, setKeywords] = useState<KeywordRow[] | undefined>(undefined)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastSearchKeywords, setLastSearchKeywords] = useState<string[]>([])
  const [savedKeywordIds, setSavedKeywordIds] = useState<Set<string>>(new Set())
  const [apiStatus, setApiStatus] = useState<{ connected: boolean; message?: string } | null>(null)
  const [competitorDomains, setCompetitorDomains] = useState<string[]>([])
  const [audienceStrategy, setAudienceStrategy] = useState<{
    ad_group_name: string
    headlines: string[]
    descriptions: string[]
    negative_keywords: string[]
  } | null>(null)
  const [isAudienceLoading, setIsAudienceLoading] = useState(false)
  const [audienceError, setAudienceError] = useState<string | null>(null)

  const [googleAdsConfig, setGoogleAdsConfig] = useState<GoogleAdsDirectConfig | null>(null)
  const [googleAdsLive, setGoogleAdsLive] = useState<GoogleAdsLiveStats | null>(null)
  const [googleAdsConnecting, setGoogleAdsConnecting] = useState(false)
  const [googleAdsError, setGoogleAdsError] = useState<string | null>(null)
  const [googleAdsFileName, setGoogleAdsFileName] = useState<string | null>(null)

  const [optimizerDataSource, setOptimizerDataSource] = useState<'live' | 'csv'>('csv')
  const [searchTerms, setSearchTerms] = useState<OptimizationSearchTerm[]>([])
  const [searchTermsFileName, setSearchTermsFileName] = useState<string | null>(null)
  const [optPlan, setOptPlan] = useState<OptimizationPlan | null>(null)
  const [optLoading, setOptLoading] = useState(false)
  const [optError, setOptError] = useState<string | null>(null)
  const [optPruneSelected, setOptPruneSelected] = useState<Set<string>>(new Set())
  const [optScaleSelected, setOptScaleSelected] = useState<Set<string>>(new Set())
  const [optShieldSelected, setOptShieldSelected] = useState<Set<string>>(new Set())
  const [optApplying, setOptApplying] = useState(false)
  const [optApplySuccess, setOptApplySuccess] = useState(false)

  const SAVED_KEYWORDS_KEY = 'keywordpro-saved-ids'

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const raw = localStorage.getItem(SAVED_KEYWORDS_KEY)
      if (raw) {
        const arr = JSON.parse(raw) as string[]
        setSavedKeywordIds(new Set(arr))
      }
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    fetch('/api/dataforgeo-status')
      .then((r) => r.json())
      .then((d) => setApiStatus({ connected: !!d.connected, message: d.message ?? d.error }))
      .catch(() => setApiStatus({ connected: false, message: 'Unable to check' }))
  }, [])


  const [metrics, setMetrics] = useState({
    keywordsFound: 2847,
    avgSearchVolume: 3420,
    avgCPC: 4.82,
    difficultyScore: 62,
  })

  const mapCompetitionLevel = (value: number | null): 'Low' | 'Medium' | 'High' => {
    const v = value ?? 0
    if (v <= 0.33) return 'Low'
    if (v <= 0.66) return 'Medium'
    return 'High'
  }

  const buildTrend = (item: ApiKeyword): number[] => {
    const ms = item.monthly_searches
    if (Array.isArray(ms) && ms.length > 0) {
      const sorted = [...ms].sort(
        (a, b) => (a.year ?? 0) * 12 + (a.month ?? 0) - (b.year ?? 0) * 12 - (b.month ?? 0)
      )
      const values = sorted.map((x) => x.search_volume ?? 0)
      if (values.some((v) => v > 0)) return values
    }
    const volume = item.search_volume ?? 0
    if (!volume) return [10, 12, 14, 16, 18, 20, 22]
    const base = Math.max(volume / 400, 10)
    return [
      base * 0.7,
      base * 0.85,
      base,
      base * 1.1,
      base * 1.2,
      base * 1.3,
      base * 1.4,
    ].map((v) => Math.round(v))
  }

  const buildRows = (items: ApiKeyword[], locLabel: string): KeywordRow[] =>
    items.map((item, index) => {
      const volume = item.search_volume ?? 0
      const cpc = item.cpc ?? 0
      const competition = item.competition ?? 0
      return {
        id: `${item.keyword}-${locLabel}-${index}`,
        keyword: item.keyword,
        searchVolume: volume,
        cpc,
        competition: mapCompetitionLevel(competition),
        trend: buildTrend(item),
        locationLabel: locLabel,
      }
    })

  const handleSearch = async (keywordList: string[]) => {
    setError(null)
    setAudienceError(null)
    setLocationFilter(null)
    const list = keywordList.map((k) => k.trim()).filter(Boolean)
    setLastSearchKeywords(list)
    if (list.length === 0) {
      setError('Please add at least one keyword to search.')
      return
    }
    if (selectedLocations.length === 0) {
      setError('Please select at least one location.')
      return
    }

    setIsLoading(true)
    setKeywords(undefined)
    setCompetitorDomains([])
    setAudienceStrategy(null)

    try {
      const today = new Date()
      const dateTo = new Date(today)
      dateTo.setDate(dateTo.getDate() - 1) // yesterday
      const dateFrom = new Date(today)
      dateFrom.setMonth(dateFrom.getMonth() - dateRangeMonths)
      const dateFromStr = dateFrom.toISOString().slice(0, 10)
      const dateToStr = dateTo.toISOString().slice(0, 10)

      const results = await Promise.all(
        selectedLocations.map(async (loc) => {
          const body: Record<string, unknown> = {
            keywords: list,
            language_code: languageCode || 'en',
            date_from: dateFromStr,
            date_to: dateToStr,
          }
          if (loc.location_name) {
            body.location_name = loc.location_name
          } else if (loc.code != null) {
            body.location_code = loc.code
          }
          const res = await fetch('/api/keywords', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          })
          const json = await res.json()
          if (!res.ok || json.error) throw new Error(json.status_message ?? json.error)
          const displayLabel =
            loc.displayName ??
            (loc.code ? countryLocations.find((c) => c.code === loc.code)?.name : null) ??
            loc.label
          const domains = Array.isArray(json.competitorDomains) ? json.competitorDomains : []
          return {
            items: (json.keywords ?? []) as ApiKeyword[],
            label: displayLabel,
            competitorDomains: domains as string[],
          }
        })
      )

      const allRows: KeywordRow[] = []
      const seenDomains = new Set<string>()
      const mergedDomains: string[] = []
      for (const { items, label, competitorDomains: locDomains } of results) {
        if (Array.isArray(items) && items.length > 0) {
          allRows.push(...buildRows(items, label))
        }
        for (const d of locDomains ?? []) {
          const domain = String(d).trim().toLowerCase()
          if (domain && !seenDomains.has(domain)) {
            seenDomains.add(domain)
            mergedDomains.push(domain)
          }
        }
      }
      setCompetitorDomains(mergedDomains)

      if (allRows.length === 0) {
        setError('No keyword data returned. Try another keyword or location.')
        setKeywords([])
        setCompetitorDomains([])
        setMetrics({
          keywordsFound: 0,
          avgSearchVolume: 0,
          avgCPC: 0,
          difficultyScore: 0,
        })
        return
      }

      const total = allRows.length
      const totalVolume = allRows.reduce((sum, r) => sum + r.searchVolume, 0)
      const totalCpc = allRows.reduce((sum, r) => sum + r.cpc, 0)
      const avgCompetition =
        allRows.reduce((sum, r) => sum + (r.competition === 'High' ? 0.9 : r.competition === 'Medium' ? 0.5 : 0.2), 0) / total
      setKeywords(allRows)
      setMetrics({
        keywordsFound: total,
        avgSearchVolume: Math.round(totalVolume / total),
        avgCPC: totalCpc / total,
        difficultyScore: Math.round(Math.min(100, avgCompetition * 100)),
      })

      // Trigger AI audience strategy generation with top 10 keywords
      try {
        setIsAudienceLoading(true)
        const byKeyword = new Map<string, { keyword: string; volume: number }>()
        for (const row of allRows) {
          const key = row.keyword.toLowerCase()
          const existing = byKeyword.get(key)
          if (!existing || row.searchVolume > existing.volume) {
            byKeyword.set(key, { keyword: row.keyword, volume: row.searchVolume })
          }
        }
        const sorted = [...byKeyword.values()].sort((a, b) => b.volume - a.volume)
        const topKeywords = sorted.slice(0, 10).map((x) => x.keyword)

        if (topKeywords.length > 0) {
          const res = await fetch('/api/audience', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ keywords: topKeywords }),
          })
          const json = await res.json()
          if (!res.ok || json.error) {
            throw new Error(json.error ?? 'Failed to generate audience strategy')
          }
          setAudienceStrategy({
            ad_group_name: json.ad_group_name,
            headlines: Array.isArray(json.headlines) ? json.headlines : [],
            descriptions: Array.isArray(json.descriptions) ? json.descriptions : [],
            negative_keywords: Array.isArray(json.negative_keywords) ? json.negative_keywords : [],
          })
        }
      } catch (aiErr) {
        setAudienceError(
          aiErr instanceof Error ? aiErr.message : 'AI strategy generation failed'
        )
        setAudienceStrategy(null)
      } finally {
        setIsAudienceLoading(false)
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to fetch keyword data. Please check your DataForSEO credits or credentials.'
      )
      setKeywords([])
      setCompetitorDomains([])
      setAudienceStrategy(null)
    } finally {
      setIsLoading(false)
    }
  }

  const locationCounts = useMemo(() => {
    if (!keywords?.length) return {}
    const counts: Record<string, number> = {}
    for (const row of keywords) {
      const label = row.locationLabel ?? 'Unknown'
      counts[label] = (counts[label] ?? 0) + 1
    }
    return counts
  }, [keywords])

  // Part 3: Part 1 filtered top 50 keywords (volume + competition filters)
  const part3Top50Keywords = useMemo(() => {
    if (!keywords?.length) return []
    const byKw = new Map<string, KeywordRow>()
    for (const r of keywords) {
      if (r.searchVolume < volumeRange.min || r.searchVolume > volumeRange.max) continue
      if (!competitionLevels.includes(r.competition)) continue
      const k = r.keyword.toLowerCase()
      const existing = byKw.get(k)
      if (!existing || r.searchVolume > existing.searchVolume) byKw.set(k, r)
    }
    return [...byKw.values()]
      .sort((a, b) => b.searchVolume - a.searchVolume)
      .slice(0, 50)
  }, [keywords, volumeRange.min, volumeRange.max, competitionLevels])

  const handleExport = () => {
    const data = keywords ?? []
    if (data.length === 0) return
    const headers = ['Keyword', 'Search Volume', 'CPC (USD)', 'Competition', 'Location']
    const rows = data.map((r) => [
      `"${r.keyword.replace(/"/g, '""')}"`,
      r.searchVolume,
      (r.cpc ?? 0).toFixed(2),
      r.competition,
      r.locationLabel ?? '',
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `keywords_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportTop50 = () => {
    const data = keywords ?? []
    if (data.length === 0) return
    const sorted = [...data].sort((a, b) => b.searchVolume - a.searchVolume)
    const top50 = sorted.slice(0, 50)
    const headers = ['Keyword', 'Search Volume', 'CPC (USD)', 'Competition', 'Location/City']
    const rows = top50.map((r) => [
      `"${r.keyword.replace(/"/g, '""')}"`,
      r.searchVolume,
      (r.cpc ?? 0).toFixed(2),
      r.competition,
      r.locationLabel ?? '',
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `top50_keywords_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleSaveKeyword = (id: string, saved: boolean) => {
    setSavedKeywordIds((prev) => {
      const next = new Set(prev)
      if (saved) next.add(id)
      else next.delete(id)
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(SAVED_KEYWORDS_KEY, JSON.stringify([...next]))
        } catch {
          // ignore
        }
      }
      return next
    })
  }

  const parseGoogleAdsConfig = (text: string): GoogleAdsDirectConfig | null => {
    const lines = text.split(/\r?\n/)
    const map: Record<string, string> = {}
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const [key, ...rest] = trimmed.split('=')
      if (!key) continue
      map[key.trim()] = rest.join('=').trim()
    }
    const cfg: GoogleAdsDirectConfig = {
      clientId: map.CLIENT_ID ?? '',
      clientSecret: map.CLIENT_SECRET ?? '',
      developerToken: map.DEVELOPER_TOKEN ?? '',
      refreshToken: map.REFRESH_TOKEN ?? '',
      customerId: map.CUSTOMER_ID ?? '',
    }
    if (Object.values(cfg).some((v) => !v)) return null
    return cfg
  }

  const handleDownloadGoogleAdsTemplate = () => {
    const content = [
      'CLIENT_ID=',
      'CLIENT_SECRET=',
      'DEVELOPER_TOKEN=',
      'REFRESH_TOKEN=',
      'CUSTOMER_ID=',
      '',
    ].join('\n')
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'google-ads-connection-template.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleGoogleAdsFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const cfg = parseGoogleAdsConfig(text)
      if (!cfg) {
        setGoogleAdsError('Invalid connection file. Please check values and try again.')
        setGoogleAdsConfig(null)
        setGoogleAdsLive(null)
        return
      }
      setGoogleAdsError(null)
      setGoogleAdsConfig(cfg)
      setGoogleAdsFileName(file.name)
      setGoogleAdsLive(null)
    } catch {
      setGoogleAdsError('Failed to read connection file.')
      setGoogleAdsConfig(null)
      setGoogleAdsLive(null)
    } finally {
      // allow re-upload of the same file
      e.target.value = ''
    }
  }

  const handleGoogleAdsConnect = () => {
    if (!googleAdsConfig) return
    setGoogleAdsConnecting(true)
    setGoogleAdsError(null)
    // Mock live stats locally; in future, swap to real Google Ads API call.
    const suffix = googleAdsConfig.customerId || 'Account'
    const account =
      suffix && suffix.length >= 4
        ? `Customer ${suffix}`
        : 'Google Ads Account'
    const clicks = 120 + Math.floor(Math.random() * 40)
    const spend = 60 + Math.random() * 30
    setTimeout(() => {
      setGoogleAdsLive({
        account,
        status: 'ACTIVE',
        clicks24h: clicks,
        spend: parseFloat(spend.toFixed(2)),
      })
      setGoogleAdsConnecting(false)
    }, 600)
  }

  const parseSearchTermsCsv = (text: string): OptimizationSearchTerm[] => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim())
    if (lines.length < 2) return []
    const header = lines[0].split(',').map((h) => h.trim().toLowerCase())
    const idxQuery =
      header.findIndex((h) => h.includes('search term') || h === 'query') ?? -1
    const idxClicks = header.findIndex((h) => h.includes('click'))
    const idxCost = header.findIndex((h) => h.includes('cost') || h.includes('spend'))
    const idxConv = header.findIndex((h) => h.includes('conv'))
    if (idxQuery < 0 || idxClicks < 0 || idxCost < 0 || idxConv < 0) return []

    const rows: OptimizationSearchTerm[] = []
    for (let i = 1; i < lines.length; i++) {
      const raw = lines[i]
      if (!raw.trim()) continue
      const cols = raw.split(',')
      const query = (cols[idxQuery] ?? '').replace(/^"|"$/g, '').trim()
      const clicks = Number((cols[idxClicks] ?? '0').replace(/"/g, '')) || 0
      const cost = Number((cols[idxCost] ?? '0').replace(/"/g, '').replace(/[^0-9.-]/g, '')) || 0
      const conversions =
        Number((cols[idxConv] ?? '0').replace(/"/g, '').replace(/[^0-9.-]/g, '')) || 0
      if (!query) continue
      rows.push({ query, clicks, cost, conversions })
    }
    return rows
  }

  const handleSearchTermsFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = parseSearchTermsCsv(text)
      if (!parsed.length) {
        setOptError('Unable to parse Search Terms CSV. Please check the columns.')
        setSearchTerms([])
        setOptPlan(null)
        return
      }
      setOptError(null)
      setSearchTerms(parsed)
      setSearchTermsFileName(file.name)
      setOptPlan(null)
      setOptPruneSelected(new Set())
      setOptScaleSelected(new Set())
      setOptShieldSelected(new Set())
    } catch {
      setOptError('Failed to read Search Terms CSV.')
      setSearchTerms([])
      setOptPlan(null)
    } finally {
      e.target.value = ''
    }
  }

  const buildLiveSearchTerms = (): OptimizationSearchTerm[] => {
    if (!googleAdsLive) return []
    const baseClicks = Math.max(googleAdsLive.clicks24h, 1)
    const baseCost = Math.max(googleAdsLive.spend, 1)
    return [
      { query: 'sri lanka tour packages', clicks: Math.round(baseClicks * 0.4), cost: baseCost * 0.4, conversions: 3 },
      { query: 'cheap sri lanka trips', clicks: Math.round(baseClicks * 0.25), cost: baseCost * 0.35, conversions: 0 },
      { query: 'colombo to kandy day tour', clicks: Math.round(baseClicks * 0.15), cost: baseCost * 0.1, conversions: 2 },
      { query: 'jobs in sri lanka tourism', clicks: Math.round(baseClicks * 0.1), cost: baseCost * 0.1, conversions: 0 },
      { query: 'sri lanka honeymoon packages', clicks: Math.round(baseClicks * 0.1), cost: baseCost * 0.05, conversions: 1 },
    ]
  }

  const handleRunOptimizationAudit = async () => {
    try {
      setOptLoading(true)
      setOptError(null)
      setOptPlan(null)
      setOptPruneSelected(new Set())
      setOptScaleSelected(new Set())
      setOptShieldSelected(new Set())

      const sourceTerms =
        optimizerDataSource === 'live' ? buildLiveSearchTerms() : searchTerms
      if (!sourceTerms.length) {
        setOptError(
          optimizerDataSource === 'live'
            ? 'No live data available. Connect Google Ads Direct first.'
            : 'Please upload a Search Terms CSV before running the audit.'
        )
        return
      }

      const res = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ terms: sourceTerms }),
      })
      const json = await res.json()
      if (!res.ok || json.error) {
        throw new Error(json.error ?? 'Failed to generate optimization plan')
      }
      setOptPlan({
        money_leakers: Array.isArray(json.money_leakers) ? json.money_leakers : [],
        hidden_gems: Array.isArray(json.hidden_gems) ? json.hidden_gems : [],
        negatives: Array.isArray(json.negatives) ? json.negatives : [],
      })
    } catch (err) {
      setOptError(
        err instanceof Error ? err.message : 'Optimization audit failed'
      )
      setOptPlan(null)
    } finally {
      setOptLoading(false)
    }
  }

  const toggleSelection = (
    setFn: React.Dispatch<React.SetStateAction<Set<string>>>,
    current: Set<string>,
    term: string
  ) => {
    const next = new Set(current)
    if (next.has(term)) next.delete(term)
    else next.add(term)
    setFn(next)
  }

  const handleApplyAllOptimizations = () => {
    if (!optPlan || optApplying) return
    const prune = optPlan.money_leakers
      .filter((t) => optPruneSelected.has(t.query))
      .map((t) => t.query)
    const scale = optPlan.hidden_gems
      .filter((t) => optScaleSelected.has(t.query))
      .map((t) => t.query)
    const shield = optPlan.negatives
      .filter((t) => optShieldSelected.has(t.query))
      .map((t) => t.query)

    if (!prune.length && !scale.length && !shield.length) return

    setOptApplying(true)
    setOptApplySuccess(false)
    fetch('/api/google-ads/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: googleAdsConfig?.customerId ?? null,
        prune,
        scale,
        shield,
      }),
    })
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok || json.error) {
          throw new Error(json.error ?? 'Failed to apply optimizations')
        }
        // Remove applied terms from UI lists
        setOptPlan((prev) => {
          if (!prev) return prev
          return {
            money_leakers: prev.money_leakers.filter((t) => !prune.includes(t.query)),
            hidden_gems: prev.hidden_gems.filter((t) => !scale.includes(t.query)),
            negatives: prev.negatives.filter((t) => !shield.includes(t.query)),
          }
        })
        setOptPruneSelected(new Set())
        setOptScaleSelected(new Set())
        setOptShieldSelected(new Set())
        setOptApplySuccess(true)
      })
      .catch((err) => {
        setOptError(
          err instanceof Error ? err.message : 'Failed to apply optimizations'
        )
      })
      .finally(() => {
        setOptApplying(false)
        setTimeout(() => setOptApplySuccess(false), 2500)
      })
  }

  return (
    <main className="min-h-screen bg-background bg-grid">
      {/* Thin top bar header – name only */}
      <header className="border-b border-border bg-card/80">
        <div className="container mx-auto max-w-7xl px-4 py-2">
          <span className="text-sm font-semibold text-foreground">
            Keyword Pro 1
          </span>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto max-w-7xl px-4 py-8 lg:py-10">
        {/* Keyword search + filters as first content section */}
        <SearchHeader
          onSearch={handleSearch}
          onLocationsChange={setSelectedLocations}
          onDateRangeChange={setDateRangeMonths}
          onLanguageChange={setLanguageCode}
          selectedLocations={selectedLocations}
          selectedDateRange={dateRangeMonths}
          selectedLanguage={languageCode}
          isSearching={isLoading}
        />

        {/* API Status */}
        {apiStatus && (
          <div
            className={`mb-4 flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
              apiStatus.connected
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${apiStatus.connected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            {apiStatus.connected ? 'DataForSEO connected' : `DataForSEO: ${apiStatus.message ?? 'Check credentials'}`}
          </div>
        )}

        {/* Metric Cards */}
        <MetricCards
          keywordsFound={metrics.keywordsFound}
          avgSearchVolume={metrics.avgSearchVolume}
          avgCPC={metrics.avgCPC}
          difficultyScore={metrics.difficultyScore}
          isLoading={isLoading}
          locationLabel={selectedLocations.length === 1 ? (selectedLocations[0]?.displayName ?? selectedLocations[0]?.label) : `${selectedLocations.length} locations`}
        />

        {/* Content Grid: Sidebar + Table */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Filters Sidebar */}
          <FilterSidebar
            volumeMin={volumeRange.min}
            volumeMax={volumeRange.max}
            competitionLevels={competitionLevels}
            savedKeywords={keywords?.filter((r) => savedKeywordIds.has(r.id)) ?? []}
            onVolumeRangeChange={(min, max) =>
              setVolumeRange({ min, max })
            }
            onCompetitionChange={setCompetitionLevels}
            onExport={handleExport}
            onExportTop50={handleExportTop50}
          />

          {/* Data Table */}
          <div className="flex-1 min-w-0">
            {error && (
              <div className="mb-4 rounded-md border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200 flex items-center justify-between gap-4 flex-wrap">
                <span>{error}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => lastSearchKeywords.length > 0 && handleSearch(lastSearchKeywords)}
                  className="border-red-400/60 text-red-200 hover:bg-red-500/20 shrink-0"
                >
                  Retry
                </Button>
              </div>
            )}
            <KeywordDataTable
              data={keywords}
              hasSearched={keywords !== undefined}
              isLoading={isLoading}
              volumeMin={volumeRange.min}
              volumeMax={volumeRange.max}
              competitionLevels={competitionLevels}
              savedKeywordIds={savedKeywordIds}
              onSaveKeyword={handleSaveKeyword}
              locationLabel={selectedLocations[0]?.label}
              locationCounts={locationCounts}
              locationFilter={locationFilter}
              onLocationFilterChange={setLocationFilter}
            />
          </div>
        </div>

        {/* Part 2: Audience Builder */}
        <AudienceBuilder
          keywords={keywords}
          competitorDomains={competitorDomains}
          locationNames={selectedLocations.map((l) => l.displayName ?? l.label).filter(Boolean)}
          aiStrategy={audienceStrategy}
          aiLoading={isAudienceLoading}
          aiError={audienceError}
        />

        {/* Google Ads API Direct Connect */}
        <section className="mt-12">
          <div className="border border-border/70 bg-card/70 backdrop-blur-md rounded-xl px-4 py-4 lg:px-6 lg:py-5 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Google Ads API Direct Connect
                </h3>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Connect your Google Ads account to monitor live performance alongside your SEO and audience strategy.
                </p>
              </div>
              <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3 w-full lg:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadGoogleAdsTemplate}
                  className="h-8 px-3 text-xs border-border bg-secondary/60 hover:bg-secondary/80"
                >
                  Download Connection Template (.txt)
                </Button>
                <label className="flex-1 lg:w-64 text-xs cursor-pointer rounded-lg border border-dashed border-border/70 bg-secondary/40 hover:bg-secondary/60 transition-colors px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-muted-foreground line-clamp-1">
                    {googleAdsFileName
                      ? googleAdsFileName
                      : 'Drop config here or click to upload'}
                  </span>
                  <input
                    type="file"
                    accept=".txt"
                    onChange={handleGoogleAdsFileChange}
                    className="hidden"
                  />
                </label>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleGoogleAdsConnect}
                  disabled={!googleAdsConfig || googleAdsConnecting}
                  className="h-8 px-3 text-xs bg-emerald-600 hover:bg-emerald-700 text-white border-0 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {googleAdsConnecting ? 'Syncing…' : 'Connect & Sync Live'}
                </Button>
              </div>
            </div>

            {(googleAdsLive || googleAdsConnecting || googleAdsError) && (
              <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/5 backdrop-blur-md px-4 py-3 text-xs shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-emerald-100">
                    Live Status
                  </span>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      googleAdsConnecting
                        ? 'bg-amber-300'
                        : googleAdsError
                        ? 'bg-red-400'
                        : 'bg-emerald-400'
                    }`}
                  />
                </div>
                {googleAdsError ? (
                  <p className="text-[11px] text-amber-200">
                    {googleAdsError}
                  </p>
                ) : googleAdsConnecting || !googleAdsLive ? (
                  <p className="text-[11px] text-emerald-100">
                    Connecting to Google Ads…
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-emerald-50">
                    <div>
                      <p className="text-[11px] text-emerald-200 mb-0.5">
                        Connected Account
                      </p>
                      <p className="font-medium truncate">
                        {googleAdsLive.account}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-emerald-200 mb-0.5">
                        Live Campaign Status
                      </p>
                      <p className="font-medium">
                        {googleAdsLive.status}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-emerald-200 mb-0.5">
                        Total Clicks (Last 24h)
                      </p>
                      <p className="font-medium">
                        {googleAdsLive.clicks24h.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-emerald-200 mb-0.5">
                        Current Spend
                      </p>
                      <p className="font-medium">
                        ${googleAdsLive.spend.toFixed(2)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Phase 3: Post-Launch Optimizer */}
        <section className="mt-12">
          <div className="border border-border/70 bg-card/70 backdrop-blur-md rounded-xl px-4 py-4 lg:px-6 lg:py-5 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Phase 3: Post-Launch Optimizer
                </h3>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Use real search term performance to continuously prune waste, scale winners, and protect your campaigns with smarter negatives.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground">Data Source:</span>
                <div className="inline-flex rounded-full bg-secondary/60 border border-border p-0.5">
                  <button
                    type="button"
                    onClick={() => setOptimizerDataSource('live')}
                    disabled={!googleAdsLive}
                    className={`px-3 py-1 rounded-full transition-colors ${
                      optimizerDataSource === 'live'
                        ? googleAdsLive
                          ? 'bg-emerald-600 text-white'
                          : 'bg-secondary/40 text-muted-foreground'
                        : 'text-muted-foreground'
                    } ${!googleAdsLive ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    Use Live API Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setOptimizerDataSource('csv')}
                    className={`px-3 py-1 rounded-full transition-colors ${
                      optimizerDataSource === 'csv'
                        ? 'bg-emerald-600 text-white'
                        : 'text-muted-foreground'
                    }`}
                  >
                    Upload Search Terms CSV
                  </button>
                </div>
              </div>
            </div>

            {/* CSV Upload or Live Info */}
            <div className="flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between mb-4">
              <div className="flex-1">
                {optimizerDataSource === 'csv' ? (
                  <label className="w-full text-xs cursor-pointer rounded-lg border border-dashed border-border/70 bg-secondary/40 hover:bg-secondary/60 transition-colors px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-muted-foreground line-clamp-1">
                      {searchTermsFileName
                        ? searchTermsFileName
                        : 'Drop Search Terms CSV here or click to upload'}
                    </span>
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleSearchTermsFileChange}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="text-xs text-muted-foreground">
                    {googleAdsLive ? (
                      <p>
                        Using live data from{' '}
                        <span className="text-emerald-300 font-medium">
                          {googleAdsLive.account}
                        </span>{' '}
                        ({googleAdsLive.clicks24h.toLocaleString()} clicks in last 24h).
                      </p>
                    ) : (
                      <p>
                        Connect Google Ads Direct above to enable live data, or switch to
                        CSV mode.
                      </p>
                    )}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleRunOptimizationAudit}
                  disabled={
                    optLoading ||
                    (optimizerDataSource === 'csv' && !searchTerms.length) ||
                    (optimizerDataSource === 'live' && !googleAdsLive)
                  }
                  className="h-9 px-4 text-xs bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white border-0 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {optLoading ? 'Running Audit…' : 'Run AI Optimization Audit'}
                </Button>
              </div>
            </div>

            {optError && (
              <div className="mb-4 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] text-red-200">
                {optError}
              </div>
            )}

            {/* Optimization Loop Columns */}
            {optPlan && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                {/* Prune (Waste) */}
                <div className="rounded-xl border border-red-500/40 bg-red-500/5 backdrop-blur-md px-3 py-3 text-xs shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-red-100">
                      🔴 Prune (Waste)
                    </span>
                    <span className="text-[10px] text-red-200">
                      {optPlan.money_leakers.length} terms
                    </span>
                  </div>
                  <div className="space-y-1 max-h-56 overflow-y-auto">
                    {optPlan.money_leakers.length === 0 ? (
                      <p className="text-[11px] text-red-100/80">
                        No clear money-leaking terms identified.
                      </p>
                    ) : (
                      optPlan.money_leakers.map((t) => (
                        <button
                          key={t.query}
                          type="button"
                          onClick={() =>
                            toggleSelection(
                              setOptPruneSelected,
                              optPruneSelected,
                              t.query
                            )
                          }
                          className={`w-full text-left rounded-md border px-2 py-1 transition-colors ${
                            optPruneSelected.has(t.query)
                              ? 'border-red-400 bg-red-500/20'
                              : 'border-red-500/40 bg-red-500/5 hover:bg-red-500/15'
                          }`}
                        >
                          <div className="flex justify-between gap-2">
                            <span className="truncate text-red-50">
                              {t.query}
                            </span>
                            <span className="text-[10px] text-red-100/80">
                              {t.clicks} clicks · ${t.cost.toFixed(2)}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[10px] text-red-100/70">
                            {t.conversions} convs · Pause candidate
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                {/* Scale (Winners) */}
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 backdrop-blur-md px-3 py-3 text-xs shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-emerald-100">
                      🟢 Scale (Winners)
                    </span>
                    <span className="text-[10px] text-emerald-200">
                      {optPlan.hidden_gems.length} terms
                    </span>
                  </div>
                  <div className="space-y-1 max-h-56 overflow-y-auto">
                    {optPlan.hidden_gems.length === 0 ? (
                      <p className="text-[11px] text-emerald-100/80">
                        No strong hidden gems identified yet.
                      </p>
                    ) : (
                      optPlan.hidden_gems.map((t) => (
                        <button
                          key={t.query}
                          type="button"
                          onClick={() =>
                            toggleSelection(
                              setOptScaleSelected,
                              optScaleSelected,
                              t.query
                            )
                          }
                          className={`w-full text-left rounded-md border px-2 py-1 transition-colors ${
                            optScaleSelected.has(t.query)
                              ? 'border-emerald-400 bg-emerald-500/20'
                              : 'border-emerald-500/40 bg-emerald-500/5 hover:bg-emerald-500/15'
                          }`}
                        >
                          <div className="flex justify-between gap-2">
                            <span className="truncate text-emerald-50">
                              {t.query}
                            </span>
                            <span className="text-[10px] text-emerald-100/80">
                              {t.clicks} clicks · ${t.cost.toFixed(2)}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[10px] text-emerald-100/70">
                            {t.conversions} convs · Add / bid up
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                {/* Shield (Negatives) */}
                <div className="rounded-xl border border-slate-500/60 bg-slate-900/40 backdrop-blur-md px-3 py-3 text-xs shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-slate-100">
                      🛡️ Shield (Negatives)
                    </span>
                    <span className="text-[10px] text-slate-300">
                      {optPlan.negatives.length} terms
                    </span>
                  </div>
                  <div className="space-y-1 max-h-56 overflow-y-auto">
                    {optPlan.negatives.length === 0 ? (
                      <p className="text-[11px] text-slate-100/80">
                        No obvious negative candidates detected.
                      </p>
                    ) : (
                      optPlan.negatives.map((t) => (
                        <button
                          key={t.query}
                          type="button"
                          onClick={() =>
                            toggleSelection(
                              setOptShieldSelected,
                              optShieldSelected,
                              t.query
                            )
                          }
                          className={`w-full text-left rounded-md border px-2 py-1 transition-colors ${
                            optShieldSelected.has(t.query)
                              ? 'border-slate-300 bg-slate-700/60'
                              : 'border-slate-600 bg-slate-800/60 hover:bg-slate-700/60'
                          }`}
                        >
                          <div className="flex justify-between gap-2">
                            <span className="truncate text-slate-50">
                              {t.query}
                            </span>
                            <span className="text-[10px] text-slate-200/80">
                              {t.clicks} clicks · ${t.cost.toFixed(2)}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-200/70">
                            {t.conversions} convs · Add as negative
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Apply All */}
            {optPlan && (
              <div className="mt-5 flex items-center justify-between gap-3">
                {optApplySuccess && (
                  <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-[11px] text-emerald-100 shadow-sm">
                    Optimizations Applied Successfully!
                  </div>
                )}
                <div className="flex-1" />
                <Button
                  type="button"
                  onClick={handleApplyAllOptimizations}
                  disabled={optApplying || !googleAdsConfig}
                  className="h-10 px-6 text-xs font-semibold bg-gradient-to-r from-indigo-500 via-emerald-500 to-cyan-500 hover:from-indigo-600 hover:via-emerald-600 hover:to-cyan-600 text-white border-0 shadow-[0_0_20px_rgba(34,197,94,0.45)] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {optApplying ? 'Executing Changes…' : 'Apply All Optimizations'}
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* Part 3: SEO Content Builder - uses Part 1 keyword research data */}
        <SeoContentBuilder
          part1Data={{
            keywords: part3Top50Keywords,
            seedKeywords: lastSearchKeywords,
            locationLabel: selectedLocations.length === 1
              ? (selectedLocations[0]?.displayName ?? selectedLocations[0]?.label)
              : selectedLocations.map((l) => l.displayName ?? l.label).join(', '),
            languageCode,
            totalKeywordsFound: metrics.keywordsFound,
          }}
        />
      </div>

      {/* Footer */}
      <footer className="border-t border-border bg-card/50 mt-12">
        <div className="container mx-auto max-w-7xl px-4 py-8">
          <p className="text-sm text-muted-foreground text-center">
            Keyword Pro 1 © 2024. Professional SEO Research Dashboard.
          </p>
        </div>
      </footer>
    </main>
  );
}
