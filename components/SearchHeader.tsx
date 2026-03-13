'use client';

import { useState, useEffect } from 'react';
import { Search, ChevronDown, ChevronRight, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GoalInputBar } from '@/components/GoalInputBar';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const MAX_SEED_KEYWORDS = 20;

// Countries (location_code)
const countryLocations = [
  { code: 2840, label: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 2826, label: 'UK', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 2036, label: 'AU', name: 'Australia', flag: '🇦🇺' },
  { code: 2144, label: 'SL', name: 'Sri Lanka', flag: '🇱🇰' },
  // Europe
  { code: 2276, label: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 2250, label: 'FR', name: 'France', flag: '🇫🇷' },
  { code: 2724, label: 'ES', name: 'Spain', flag: '🇪🇸' },
  { code: 2380, label: 'IT', name: 'Italy', flag: '🇮🇹' },
  { code: 2496, label: 'NL', name: 'Netherlands', flag: '🇳🇱' },
  { code: 2616, label: 'PT', name: 'Portugal', flag: '🇵🇹' },
  { code: 2015, label: 'BE', name: 'Belgium', flag: '🇧🇪' },
  { code: 2343, label: 'IE', name: 'Ireland', flag: '🇮🇪' },
];

// Cities by country (DataForSEO location_name format: City,State,Country)
const ukCities = [
  { location_name: 'London,England,United Kingdom', label: 'London', name: 'London, UK' },
  { location_name: 'Manchester,England,United Kingdom', label: 'Manchester', name: 'Manchester, UK' },
  { location_name: 'Birmingham,England,United Kingdom', label: 'Birmingham', name: 'Birmingham, UK' },
  { location_name: 'Edinburgh,Scotland,United Kingdom', label: 'Edinburgh', name: 'Edinburgh, UK' },
  { location_name: 'Glasgow,Scotland,United Kingdom', label: 'Glasgow', name: 'Glasgow, UK' },
  { location_name: 'Leeds,England,United Kingdom', label: 'Leeds', name: 'Leeds, UK' },
  { location_name: 'Liverpool,England,United Kingdom', label: 'Liverpool', name: 'Liverpool, UK' },
  { location_name: 'Bristol,England,United Kingdom', label: 'Bristol', name: 'Bristol, UK' },
];

const auCities = [
  { location_name: 'Sydney,New South Wales,Australia', label: 'Sydney', name: 'Sydney, AU' },
  { location_name: 'Melbourne,Victoria,Australia', label: 'Melbourne', name: 'Melbourne, AU' },
  { location_name: 'Brisbane,Queensland,Australia', label: 'Brisbane', name: 'Brisbane, AU' },
  { location_name: 'Perth,Western Australia,Australia', label: 'Perth', name: 'Perth, AU' },
  { location_name: 'Adelaide,South Australia,Australia', label: 'Adelaide', name: 'Adelaide, AU' },
  { location_name: 'Gold Coast,Queensland,Australia', label: 'Gold Coast', name: 'Gold Coast, AU' },
  { location_name: 'Canberra,Australian Capital Territory,Australia', label: 'Canberra', name: 'Canberra, AU' },
  { location_name: 'Hobart,Tasmania,Australia', label: 'Hobart', name: 'Hobart, AU' },
];

const usCities = [
  { location_name: 'New York,New York,United States', label: 'New York', name: 'New York, US' },
  { location_name: 'Los Angeles,California,United States', label: 'Los Angeles', name: 'Los Angeles, US' },
  { location_name: 'Chicago,Illinois,United States', label: 'Chicago', name: 'Chicago, US' },
  { location_name: 'Houston,Texas,United States', label: 'Houston', name: 'Houston, US' },
  { location_name: 'Phoenix,Arizona,United States', label: 'Phoenix', name: 'Phoenix, US' },
  { location_name: 'Philadelphia,Pennsylvania,United States', label: 'Philadelphia', name: 'Philadelphia, US' },
  { location_name: 'San Antonio,Texas,United States', label: 'San Antonio', name: 'San Antonio, US' },
  { location_name: 'San Diego,California,United States', label: 'San Diego', name: 'San Diego, US' },
  { location_name: 'Dallas,Texas,United States', label: 'Dallas', name: 'Dallas, US' },
  { location_name: 'San Francisco,California,United States', label: 'San Francisco', name: 'San Francisco, US' },
];

const slCities = [
  { location_name: 'Colombo,Western,Sri Lanka', label: 'Colombo', name: 'Colombo, SL' },
  { location_name: 'Kandy,Central,Sri Lanka', label: 'Kandy', name: 'Kandy, SL' },
  { location_name: 'Galle,Southern,Sri Lanka', label: 'Galle', name: 'Galle, SL' },
  { location_name: 'Jaffna,Northern,Sri Lanka', label: 'Jaffna', name: 'Jaffna, SL' },
  { location_name: 'Negombo,Western,Sri Lanka', label: 'Negombo', name: 'Negombo, SL' },
  { location_name: 'Anuradhapura,North Central,Sri Lanka', label: 'Anuradhapura', name: 'Anuradhapura, SL' },
  { location_name: 'Trincomalee,Eastern,Sri Lanka', label: 'Trincomalee', name: 'Trincomalee, SL' },
  { location_name: 'Gampaha,Western,Sri Lanka', label: 'Gampaha', name: 'Gampaha, SL' },
];

// European cities (DataForSEO location_name format)
const deCities = [
  { location_name: 'Berlin,Berlin,Germany', label: 'Berlin', name: 'Berlin, DE' },
  { location_name: 'Munich,Bavaria,Germany', label: 'Munich', name: 'Munich, DE' },
  { location_name: 'Hamburg,Hamburg,Germany', label: 'Hamburg', name: 'Hamburg, DE' },
  { location_name: 'Frankfurt,Hesse,Germany', label: 'Frankfurt', name: 'Frankfurt, DE' },
  { location_name: 'Cologne,North Rhine-Westphalia,Germany', label: 'Cologne', name: 'Cologne, DE' },
  { location_name: 'Stuttgart,Baden-Württemberg,Germany', label: 'Stuttgart', name: 'Stuttgart, DE' },
  { location_name: 'Düsseldorf,North Rhine-Westphalia,Germany', label: 'Düsseldorf', name: 'Düsseldorf, DE' },
  { location_name: 'Leipzig,Saxony,Germany', label: 'Leipzig', name: 'Leipzig, DE' },
];

const frCities = [
  { location_name: 'Paris,Île-de-France,France', label: 'Paris', name: 'Paris, FR' },
  { location_name: 'Lyon,Auvergne-Rhône-Alpes,France', label: 'Lyon', name: 'Lyon, FR' },
  { location_name: 'Marseille,Provence-Alpes-Côte d\'Azur,France', label: 'Marseille', name: 'Marseille, FR' },
  { location_name: 'Toulouse,Occitanie,France', label: 'Toulouse', name: 'Toulouse, FR' },
  { location_name: 'Nice,Provence-Alpes-Côte d\'Azur,France', label: 'Nice', name: 'Nice, FR' },
  { location_name: 'Bordeaux,Nouvelle-Aquitaine,France', label: 'Bordeaux', name: 'Bordeaux, FR' },
  { location_name: 'Lille,Hauts-de-France,France', label: 'Lille', name: 'Lille, FR' },
  { location_name: 'Strasbourg,Grand Est,France', label: 'Strasbourg', name: 'Strasbourg, FR' },
];

const esCities = [
  { location_name: 'Madrid,Community of Madrid,Spain', label: 'Madrid', name: 'Madrid, ES' },
  { location_name: 'Barcelona,Catalonia,Spain', label: 'Barcelona', name: 'Barcelona, ES' },
  { location_name: 'Valencia,Valencian Community,Spain', label: 'Valencia', name: 'Valencia, ES' },
  { location_name: 'Seville,Andalusia,Spain', label: 'Seville', name: 'Seville, ES' },
  { location_name: 'Bilbao,Basque Country,Spain', label: 'Bilbao', name: 'Bilbao, ES' },
  { location_name: 'Málaga,Andalusia,Spain', label: 'Málaga', name: 'Málaga, ES' },
  { location_name: 'Zaragoza,Aragon,Spain', label: 'Zaragoza', name: 'Zaragoza, ES' },
  { location_name: 'Murcia,Murcia,Spain', label: 'Murcia', name: 'Murcia, ES' },
];

const itCities = [
  { location_name: 'Rome,Lazio,Italy', label: 'Rome', name: 'Rome, IT' },
  { location_name: 'Milan,Lombardy,Italy', label: 'Milan', name: 'Milan, IT' },
  { location_name: 'Naples,Campania,Italy', label: 'Naples', name: 'Naples, IT' },
  { location_name: 'Turin,Piedmont,Italy', label: 'Turin', name: 'Turin, IT' },
  { location_name: 'Florence,Tuscany,Italy', label: 'Florence', name: 'Florence, IT' },
  { location_name: 'Venice,Veneto,Italy', label: 'Venice', name: 'Venice, IT' },
  { location_name: 'Bologna,Emilia-Romagna,Italy', label: 'Bologna', name: 'Bologna, IT' },
  { location_name: 'Genoa,Liguria,Italy', label: 'Genoa', name: 'Genoa, IT' },
];

const nlCities = [
  { location_name: 'Amsterdam,North Holland,Netherlands', label: 'Amsterdam', name: 'Amsterdam, NL' },
  { location_name: 'Rotterdam,South Holland,Netherlands', label: 'Rotterdam', name: 'Rotterdam, NL' },
  { location_name: 'The Hague,South Holland,Netherlands', label: 'The Hague', name: 'The Hague, NL' },
  { location_name: 'Utrecht,Utrecht,Netherlands', label: 'Utrecht', name: 'Utrecht, NL' },
  { location_name: 'Eindhoven,North Brabant,Netherlands', label: 'Eindhoven', name: 'Eindhoven, NL' },
  { location_name: 'Groningen,Groningen,Netherlands', label: 'Groningen', name: 'Groningen, NL' },
];

const ptCities = [
  { location_name: 'Lisbon,Lisbon,Portugal', label: 'Lisbon', name: 'Lisbon, PT' },
  { location_name: 'Porto,Porto,Portugal', label: 'Porto', name: 'Porto, PT' },
  { location_name: 'Braga,Braga,Portugal', label: 'Braga', name: 'Braga, PT' },
  { location_name: 'Coimbra,Coimbra,Portugal', label: 'Coimbra', name: 'Coimbra, PT' },
  { location_name: 'Faro,Faro,Portugal', label: 'Faro', name: 'Faro, PT' },
];

const beCities = [
  { location_name: 'Brussels,Brussels-Capital,Belgium', label: 'Brussels', name: 'Brussels, BE' },
  { location_name: 'Antwerp,Flanders,Belgium', label: 'Antwerp', name: 'Antwerp, BE' },
  { location_name: 'Ghent,Flanders,Belgium', label: 'Ghent', name: 'Ghent, BE' },
  { location_name: 'Bruges,Flanders,Belgium', label: 'Bruges', name: 'Bruges, BE' },
  { location_name: 'Liège,Wallonia,Belgium', label: 'Liège', name: 'Liège, BE' },
];

const ieCities = [
  { location_name: 'Dublin,Dublin,Ireland', label: 'Dublin', name: 'Dublin, IE' },
  { location_name: 'Cork,Cork,Ireland', label: 'Cork', name: 'Cork, IE' },
  { location_name: 'Galway,Galway,Ireland', label: 'Galway', name: 'Galway, IE' },
  { location_name: 'Limerick,Limerick,Ireland', label: 'Limerick', name: 'Limerick, IE' },
  { location_name: 'Waterford,Waterford,Ireland', label: 'Waterford', name: 'Waterford, IE' },
];

const citiesByCountry: Record<string, { location_name: string; label: string; name: string }[]> = {
  UK: ukCities,
  AU: auCities,
  US: usCities,
  SL: slCities,
  DE: deCities,
  FR: frCities,
  ES: esCities,
  IT: itCities,
  NL: nlCities,
  PT: ptCities,
  BE: beCities,
  IE: ieCities,
};

export const locations = countryLocations;

export type LocationOption =
  | { code: number; label: string; name: string; flag: string }
  | { location_name: string; label: string; name: string };

export type SelectedLocation = { code?: number; location_name?: string; label: string; displayName?: string };

export type DateRangeMonths = 3 | 6 | 12;

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'de', name: 'German' },
  { code: 'fr', name: 'French' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'it', name: 'Italian' },
  { code: 'nl', name: 'Dutch' },
  { code: 'hi', name: 'Hindi' },
  { code: 'ja', name: 'Japanese' },
  { code: 'zh', name: 'Chinese' },
];

interface SearchHeaderProps {
  onSearch?: (keywords: string[]) => void;
  onLocationsChange?: (locations: SelectedLocation[]) => void;
  onDateRangeChange?: (months: DateRangeMonths) => void;
  onLanguageChange?: (code: string) => void;
  selectedLocations?: SelectedLocation[];
  selectedDateRange?: DateRangeMonths;
  selectedLanguage?: string;
  isSearching?: boolean;
}

export function SearchHeader({
  onSearch,
  onLocationsChange,
  onDateRangeChange,
  onLanguageChange,
  selectedLocations = [{ code: 2840, label: 'US' }],
  selectedDateRange = 12,
  selectedLanguage = 'en',
  isSearching,
}: SearchHeaderProps) {
  const [inputValue, setInputValue] = useState('');
  const [seedKeywords, setSeedKeywords] = useState<string[]>([]);
  const [selected, setSelected] = useState<SelectedLocation[]>(selectedLocations);
  const [showHint, setShowHint] = useState(false);
  const [expandedCities, setExpandedCities] = useState<Record<string, boolean>>({
    UK: false,
    AU: false,
    US: false,
    SL: false,
    DE: false,
    FR: false,
    ES: false,
    IT: false,
    NL: false,
    PT: false,
    BE: false,
    IE: false,
  });

  const toggleCitiesExpand = (country: string) => {
    setExpandedCities((prev) => ({ ...prev, [country]: !prev[country] }));
  };

  const getDisplayFlag = () => {
    if (selected[0]?.code)
      return countryLocations.find((l) => l.code === selected[0]?.code)?.flag;
    if (selected[0]?.location_name) {
      const countryKey = Object.entries(citiesByCountry).find(([, cities]) =>
        cities.some((c) => c.location_name === selected[0]?.location_name)
      )?.[0];
      return countryKey ? countryLocations.find((l) => l.label === countryKey)?.flag : '🌐';
    }
    return '🌐';
  };

  useEffect(() => {
    setSelected(selectedLocations);
  }, [selectedLocations]);

  const isSelected = (loc: LocationOption) => {
    if ('code' in loc) {
      return selected.some((s) => s.code === loc.code);
    }
    return selected.some((s) => s.location_name === loc.location_name);
  };

  const toggleLocation = (loc: LocationOption, countryName?: string) => {
    if ('code' in loc) {
      const next = selected.some((s) => s.code === loc.code)
        ? selected.filter((s) => s.code !== loc.code)
        : [...selected, { code: loc.code, label: loc.label, displayName: loc.name }];
      if (next.length > 0) {
        setSelected(next);
        onLocationsChange?.(next);
      }
    } else {
      const displayName = countryName ? `${loc.label}, ${countryName}` : loc.name;
      const next = selected.some((s) => s.location_name === loc.location_name)
        ? selected.filter((s) => s.location_name !== loc.location_name)
        : [...selected, { location_name: loc.location_name, label: loc.label, displayName }];
      if (next.length > 0) {
        setSelected(next);
        onLocationsChange?.(next);
      }
    }
  };

  const addKeyword = () => {
    const parts = inputValue
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (parts.length === 0) return;

    setSeedKeywords((prev) => {
      const seen = new Set(prev);
      const added: string[] = [];
      for (const kw of parts) {
        if (seen.has(kw)) continue;
        if (prev.length + added.length >= MAX_SEED_KEYWORDS) break;
        seen.add(kw);
        added.push(kw);
      }
      return prev.length + added.length > 0 ? [...prev, ...added] : prev;
    });
    setInputValue('');
  };

  const removeKeyword = (index: number) => {
    setSeedKeywords((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSearch = () => {
    if (seedKeywords.length > 0) {
      onSearch?.(seedKeywords);
    } else {
      const list = inputValue
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      if (list.length > 0) onSearch?.(list.slice(0, MAX_SEED_KEYWORDS));
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addKeyword();
    }
  };

  return (
    <section className="mb-6">
      <div className="flex flex-col gap-4">
        {/* Top row inside content: logo + filters (non-sticky) */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0">
              <span className="text-white font-bold text-base">K</span>
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-foreground truncate">
                Keyword Pro 1
              </h2>
              <p className="text-[10px] text-muted-foreground">SEO Research</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <select
              value={selectedLanguage}
              onChange={(e) => onLanguageChange?.(e.target.value)}
              className="h-8 px-2 rounded-md border border-border bg-secondary text-foreground text-xs"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
            <select
              value={selectedDateRange}
              onChange={(e) =>
                onDateRangeChange?.(
                  Math.min(
                    12,
                    Math.max(3, Number(e.target.value) || 12),
                  ) as DateRangeMonths,
                )
              }
              className="h-8 px-2 rounded-md border border-border bg-secondary text-foreground text-xs"
            >
              <option value={3}>Last 3 months</option>
              <option value={6}>Last 6 months</option>
              <option value={12}>Last 12 months</option>
            </select>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 h-8 px-2 bg-secondary hover:bg-secondary/80 border-border text-foreground text-xs"
                >
                  <span className="text-sm">{getDisplayFlag()}</span>
                  <span className="hidden sm:inline max-w-[100px] truncate">
                    {selected.length > 1
                      ? `${selected.length} locations`
                      : selected[0]?.displayName ??
                        selected[0]?.label ??
                        'Select'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="bg-card border-border max-h-[70vh] overflow-y-auto"
              >
                {countryLocations.map((loc) => {
                  const cities = citiesByCountry[loc.label];
                  const isExpanded = expandedCities[loc.label] ?? false;
                  return (
                    <div key={loc.code}>
                      <DropdownMenuItem
                        onSelect={(e) => {
                          e.preventDefault();
                          toggleLocation(loc);
                        }}
                        className="flex items-center gap-2 cursor-pointer text-foreground focus:bg-accent focus:text-accent-foreground"
                      >
                        <Checkbox
                          checked={isSelected(loc)}
                          className="pointer-events-none"
                        />
                        <span className="text-lg">{loc.flag}</span>
                        <span>
                          {loc.name} ({loc.label})
                        </span>
                      </DropdownMenuItem>
                      {cities && cities.length > 0 && (
                        <div className="pl-4 pr-2 py-1 border-l-2 border-border/50 ml-2 mb-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleCitiesExpand(loc.label);
                            }}
                            className="flex items-center gap-2 w-full px-2 py-1.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider hover:bg-secondary/50 rounded cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                            )}
                            {loc.label} Cities ({cities.length})
                          </button>
                          {isExpanded &&
                            cities.map((city) => (
                              <DropdownMenuItem
                                key={city.location_name}
                                onSelect={(e) => {
                                  e.preventDefault();
                                  toggleLocation(city, loc.name);
                                }}
                                className="flex items-center gap-2 cursor-pointer text-foreground focus:bg-accent focus:text-accent-foreground text-sm pl-6"
                              >
                                <Checkbox
                                  checked={isSelected(city)}
                                  className="pointer-events-none"
                                />
                                <span>{city.name}</span>
                              </DropdownMenuItem>
                            ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Keyword generator + seed inputs – seeds visible inside the enter keywords bar */}
        <div className="max-w-2xl flex flex-col gap-3">
          <GoalInputBar
            onKeywordsGenerated={(keywords) => {
              const next = keywords.slice(0, MAX_SEED_KEYWORDS);
              setSeedKeywords(next);
              setInputValue(next.join(', '));
            }}
            existingSeeds={seedKeywords}
            syncMode="replace"
            disabled={isSearching}
          />
          <div className="rounded-lg bg-secondary/60 border border-border px-3 py-2.5 flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              {seedKeywords.map((kw, i) => (
                <span
                  key={`${kw}-${i}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-secondary border border-border text-xs md:text-sm text-foreground"
                >
                  {kw}
                  <button
                    type="button"
                    onClick={() => removeKeyword(i)}
                    className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                    aria-label="Remove keyword"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
              {seedKeywords.length < MAX_SEED_KEYWORDS && (
                <span className="text-[11px] text-muted-foreground self-center">
                  {seedKeywords.length}/{MAX_SEED_KEYWORDS} seeds
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Add keyword (Enter or +) — max 20 seeds"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyPress}
                  onFocus={() => setShowHint(true)}
                  onBlur={() => setShowHint(false)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-secondary text-foreground placeholder:text-muted-foreground border border-border focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all text-sm"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={addKeyword}
                disabled={
                  seedKeywords.length >= MAX_SEED_KEYWORDS ||
                  !inputValue.trim()
                }
                className="shrink-0 border-border h-9 w-9"
                title="Add seed keyword"
              >
                <Plus className="w-4 h-4" />
              </Button>
              <Button
                type="button"
                onClick={handleSearch}
                disabled={
                  isSearching ||
                  (seedKeywords.length === 0 && !inputValue.trim())
                }
                className="h-9 gap-1.5 px-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white border-0 text-xs disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Search className="w-3.5 h-3.5" />
                {isSearching ? 'Searching...' : 'Search'}
              </Button>
            </div>
          </div>
          {showHint && (
            <div className="text-[11px] text-muted-foreground bg-card/80 border border-border/60 rounded-md px-3 py-1 shadow-sm max-w-full">
              Type multiple keywords separated by commas (e.g.{' '}
              <span className="font-mono">
                seo, backlinks, keyword research
              </span>
              ). Press Enter or + to add them as seeds.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
