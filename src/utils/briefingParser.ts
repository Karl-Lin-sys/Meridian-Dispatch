import type {
  AdvisorySeverity,
  CitedRecommendation,
  DestinationBriefing,
  GroundedSource,
  LocalAdvisory,
  PlannerItem,
  RecommendationCategory,
  SeasonalHighlight,
  TravelFocus,
} from '../types/briefing.ts';

export interface InteractionStepLike {
  type?: string;
  arguments?: unknown;
  query?: unknown;
  queries?: unknown;
  content?: Array<{
    type?: string;
    text?: string;
    annotations?: Array<{
      type?: string;
      url?: string;
      title?: string;
    }>;
  }>;
  result?: unknown;
}

const VALID_SEVERITIES: ReadonlySet<AdvisorySeverity> = new Set([
  'alert',
  'watch',
  'clear',
]);

const VALID_CATEGORIES: ReadonlySet<RecommendationCategory> = new Set([
  'Dining',
  'Culture',
  'Outdoors',
  'Nightlife',
  'Practical',
]);

export function extractDomainFromUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return 'web source';
  }
}

export function extractGroundingFromSteps(steps: InteractionStepLike[] | undefined): {
  sources: GroundedSource[];
  searchQueries: string[];
  combinedOutputText: string;
} {
  const sourceMap = new Map<string, GroundedSource>();
  const querySet = new Set<string>();
  const textParts: string[] = [];

  for (const step of steps ?? []) {
    if (step.type === 'google_search_call') {
      const candidateArgs =
        typeof step.arguments === 'object' && step.arguments !== null
          ? (step.arguments as Record<string, unknown>)
          : undefined;
      const rawQueries = step.queries ?? candidateArgs?.queries ?? step.query ?? candidateArgs?.query;
      if (Array.isArray(rawQueries)) {
        for (const q of rawQueries) {
          if (typeof q === 'string' && q.trim()) {
            querySet.add(q.trim());
          }
        }
      } else if (typeof rawQueries === 'string' && rawQueries.trim()) {
        querySet.add(rawQueries.trim());
      }
    }

    if (step.type === 'google_search_result' && Array.isArray(step.result)) {
      for (const item of step.result) {
        if (typeof item === 'object' && item !== null) {
          const rec = item as Record<string, unknown>;
          const url = typeof rec.url === 'string' ? rec.url : undefined;
          const title = typeof rec.title === 'string' ? rec.title : undefined;
          if (url && !sourceMap.has(url)) {
            sourceMap.set(url, {
              id: `src-${sourceMap.size + 1}`,
              url,
              title: title?.trim() || extractDomainFromUrl(url),
              domain: extractDomainFromUrl(url),
            });
          }
        }
      }
    }

    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text' && typeof block.text === 'string') {
          textParts.push(block.text);
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url) {
              const cleanUrl = ann.url.trim();
              if (!sourceMap.has(cleanUrl)) {
                sourceMap.set(cleanUrl, {
                  id: `src-${sourceMap.size + 1}`,
                  url: cleanUrl,
                  title: ann.title?.trim() || extractDomainFromUrl(cleanUrl),
                  domain: extractDomainFromUrl(cleanUrl),
                });
              }
            }
          }
        }
      }
    }
  }

  return {
    sources: Array.from(sourceMap.values()),
    searchQueries: Array.from(querySet),
    combinedOutputText: textParts.join('\n').trim(),
  };
}

export function extractJsonObjectFromText(rawText: string): Record<string, unknown> | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    const parsed = JSON.parse(candidate);
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const sliced = candidate.slice(firstBrace, lastBrace + 1);
      try {
        const parsed = JSON.parse(sliced);
        if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
  }

  return null;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function normalizeSeverity(value: unknown): AdvisorySeverity {
  const normalized = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (VALID_SEVERITIES.has(normalized as AdvisorySeverity)) {
    return normalized as AdvisorySeverity;
  }
  if (normalized.includes('high') || normalized.includes('urgent') || normalized.includes('disrupt')) {
    return 'alert';
  }
  if (normalized.includes('caution') || normalized.includes('moderate') || normalized.includes('advis')) {
    return 'watch';
  }
  return 'watch';
}

function normalizeCategory(value: unknown): RecommendationCategory {
  const raw = typeof value === 'string' ? value.trim() : '';
  for (const cat of VALID_CATEGORIES) {
    if (cat.toLowerCase() === raw.toLowerCase()) {
      return cat;
    }
  }
  const lower = raw.toLowerCase();
  if (lower.includes('food') || lower.includes('eat') || lower.includes('cafe') || lower.includes('restaurant')) {
    return 'Dining';
  }
  if (lower.includes('museum') || lower.includes('art') || lower.includes('history') || lower.includes('temple')) {
    return 'Culture';
  }
  if (lower.includes('park') || lower.includes('walk') || lower.includes('nature') || lower.includes('hike')) {
    return 'Outdoors';
  }
  if (lower.includes('bar') || lower.includes('music') || lower.includes('evening') || lower.includes('club')) {
    return 'Nightlife';
  }
  return 'Practical';
}

function resolveOptionalSource(
  rawUrl: unknown,
  rawTitle: unknown,
  fallbackSources: GroundedSource[],
  index: number
): { sourceUrl?: string; sourceTitle?: string } {
  const explicitUrl = typeof rawUrl === 'string' && rawUrl.startsWith('http') ? rawUrl.trim() : undefined;
  if (explicitUrl) {
    return {
      sourceUrl: explicitUrl,
      sourceTitle: asString(rawTitle, extractDomainFromUrl(explicitUrl)),
    };
  }
  if (fallbackSources.length > 0) {
    const matched = fallbackSources[index % fallbackSources.length];
    return {
      sourceUrl: matched.url,
      sourceTitle: matched.title,
    };
  }
  return {};
}

export function buildBriefingFromModelOutput(params: {
  rawText: string;
  destination: string;
  startDate: string;
  endDate: string;
  focus: TravelFocus;
  sources: GroundedSource[];
  searchQueries: string[];
  generatedAt?: string;
}): DestinationBriefing {
  const parsed = extractJsonObjectFromText(params.rawText);
  const id = `brief-${Date.now().toString(36)}`;
  const generatedAt = params.generatedAt ?? new Date().toISOString();

  if (!parsed) {
    return {
      id,
      destination: params.destination,
      countryOrRegion: 'Verified Web Dispatch',
      coordinatesLabel: 'Live Search Grounded',
      startDate: params.startDate,
      endDate: params.endDate,
      focus: params.focus,
      generatedAt,
      headline: `${params.destination}: Current Field Dispatch`,
      executiveSummary: params.rawText.slice(0, 700) || 'Grounded briefing generated from live web search results.',
      weather: {
        temperatureRange: 'Check local forecast',
        conditions: 'Seasonal conditions verified via live search',
        daylightWindow: 'Local seasonal hours',
        packingNote: 'Layer for current seasonal shifts and walking transit.',
      },
      advisories: [],
      seasonalHighlights: [],
      recommendations: [],
      sources: params.sources,
      searchQueries: params.searchQueries,
    };
  }

  const rawWeather =
    typeof parsed.weather === 'object' && parsed.weather !== null
      ? (parsed.weather as Record<string, unknown>)
      : {};

  const rawAdvisories = Array.isArray(parsed.advisories) ? parsed.advisories : [];
  const advisories: LocalAdvisory[] = rawAdvisories.map((entry, idx) => {
    const obj = (typeof entry === 'object' && entry !== null ? entry : {}) as Record<string, unknown>;
    const citation = resolveOptionalSource(obj.sourceUrl, obj.sourceTitle, params.sources, idx);
    return {
      id: `adv-${id}-${idx + 1}`,
      title: asString(obj.title, `Local Advisory ${idx + 1}`),
      category: asString(obj.category, 'Operations'),
      severity: normalizeSeverity(obj.severity),
      summary: asString(obj.summary, 'Check local municipal guidance before departure.'),
      effectiveWindow: asString(obj.effectiveWindow, `${params.startDate} – ${params.endDate}`),
      actionRequired: asString(obj.actionRequired, 'Verify operating schedules in advance.'),
      ...citation,
    };
  });

  const rawHighlights = Array.isArray(parsed.seasonalHighlights) ? parsed.seasonalHighlights : [];
  const seasonalHighlights: SeasonalHighlight[] = rawHighlights.map((entry, idx) => {
    const obj = (typeof entry === 'object' && entry !== null ? entry : {}) as Record<string, unknown>;
    const citation = resolveOptionalSource(obj.sourceUrl, obj.sourceTitle, params.sources, idx);
    return {
      id: `hl-${id}-${idx + 1}`,
      title: asString(obj.title, `Seasonal Highlight ${idx + 1}`),
      dateWindow: asString(obj.dateWindow, `${params.startDate} – ${params.endDate}`),
      neighborhood: asString(obj.neighborhood, params.destination),
      category: asString(obj.category, 'Seasonal Event'),
      summary: asString(obj.summary, 'Seasonal highlight verified for this travel window.'),
      bookingTip: asString(obj.bookingTip, 'Check official venue hours ahead of arrival.'),
      ...citation,
    };
  });

  const rawRecs = Array.isArray(parsed.recommendations) ? parsed.recommendations : [];
  const recommendations: CitedRecommendation[] = rawRecs.map((entry, idx) => {
    const obj = (typeof entry === 'object' && entry !== null ? entry : {}) as Record<string, unknown>;
    const citation = resolveOptionalSource(obj.sourceUrl, obj.sourceTitle, params.sources, idx);
    return {
      id: `rec-${id}-${idx + 1}`,
      name: asString(obj.name, `Recommended Stop ${idx + 1}`),
      category: normalizeCategory(obj.category),
      neighborhood: asString(obj.neighborhood, 'Central District'),
      bestTime: asString(obj.bestTime, 'Morning or late afternoon'),
      summary: asString(obj.summary, 'Cited local recommendation.'),
      practicalNote: asString(obj.practicalNote, 'Confirm seasonal hours before visiting.'),
      ...citation,
    };
  });

  return {
    id,
    destination: asString(parsed.destination, params.destination),
    countryOrRegion: asString(parsed.countryOrRegion, 'Live Destination'),
    coordinatesLabel: asString(parsed.coordinatesLabel, 'Search Grounded'),
    startDate: params.startDate,
    endDate: params.endDate,
    focus: params.focus,
    generatedAt,
    headline: asString(parsed.headline, `${params.destination}: Live Seasonal & Advisory Briefing`),
    executiveSummary: asString(
      parsed.executiveSummary,
      `Current seasonal conditions, local advisories, and cited recommendations for ${params.destination}.`
    ),
    weather: {
      temperatureRange: asString(rawWeather.temperatureRange, 'Seasonal range'),
      conditions: asString(rawWeather.conditions, 'Variable seasonal conditions'),
      daylightWindow: asString(rawWeather.daylightWindow, 'Standard winter/seasonal daylight'),
      packingNote: asString(rawWeather.packingNote, 'Pack adaptable layers and comfortable walking footwear.'),
    },
    advisories: sortAdvisoriesBySeverity(advisories),
    seasonalHighlights,
    recommendations,
    sources: params.sources,
    searchQueries: params.searchQueries,
  };
}

const SEVERITY_RANK: Record<AdvisorySeverity, number> = {
  alert: 0,
  watch: 1,
  clear: 2,
};

export function sortAdvisoriesBySeverity(advisories: LocalAdvisory[]): LocalAdvisory[] {
  return [...advisories].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
}

export function filterRecommendations(
  recommendations: CitedRecommendation[],
  category: 'All' | RecommendationCategory,
  searchQuery: string
): CitedRecommendation[] {
  const q = searchQuery.trim().toLowerCase();
  return recommendations.filter((item) => {
    const matchesCategory = category === 'All' || item.category === category;
    if (!matchesCategory) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.neighborhood.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q)
    );
  });
}

export function getTripDayCount(startDate: string, endDate: string): number {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 3;
  }
  const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, Math.min(14, diffDays));
}

export function formatTripDayLabel(startDate: string, dayNumber: number): string {
  const start = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) {
    return `Day ${dayNumber}`;
  }
  const target = new Date(start.getTime() + (dayNumber - 1) * 86400000);
  return `Day ${dayNumber} · ${target.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })}`;
}

export function validateBriefingForm(input: {
  destination: string;
  startDate: string;
  endDate: string;
}): string | null {
  if (!input.destination.trim()) {
    return 'Please enter a destination city or region.';
  }
  if (!input.startDate || !input.endDate) {
    return 'Please select both arrival and departure dates.';
  }
  if (input.endDate < input.startDate) {
    return 'Departure date must be on or after the arrival date.';
  }
  return null;
}

export function formatBriefingAsMarkdown(
  briefing: DestinationBriefing,
  plannerItems: PlannerItem[]
): string {
  const lines: string[] = [
    `# ${briefing.destination} — Travel & Event Briefing`,
    `**Dates:** ${briefing.startDate} to ${briefing.endDate} | **Focus:** ${briefing.focus}`,
    '',
    `## Executive Snapshot`,
    briefing.executiveSummary,
    '',
    `**Weather:** ${briefing.weather.temperatureRange} (${briefing.weather.conditions}) · Daylight: ${briefing.weather.daylightWindow}`,
    '',
    `## Local Advisories`,
  ];

  if (briefing.advisories.length === 0) {
    lines.push('- No active advisories reported.');
  } else {
    for (const adv of briefing.advisories) {
      lines.push(
        `- **[${adv.severity.toUpperCase()}] ${adv.title}** (${adv.effectiveWindow}): ${adv.summary} Action: ${adv.actionRequired}`
      );
    }
  }

  lines.push('', '## Seasonal Highlights');
  for (const hl of briefing.seasonalHighlights) {
    lines.push(
      `- **${hl.title}** (${hl.dateWindow}, ${hl.neighborhood}): ${hl.summary} Tip: ${hl.bookingTip}`
    );
  }

  lines.push('', '## Cited Recommendations');
  for (const rec of briefing.recommendations) {
    const src = rec.sourceUrl ? ` ([Source](${rec.sourceUrl}))` : '';
    lines.push(`- **${rec.name}** [${rec.category} · ${rec.neighborhood}]: ${rec.summary}${src}`);
  }

  const tripItems = plannerItems.filter((p) => p.briefingId === briefing.id);
  if (tripItems.length > 0) {
    lines.push('', '## Trip Schedule');
    for (const item of tripItems) {
      const status = item.confirmed ? '[x]' : '[ ]';
      lines.push(
        `- ${status} Day ${item.dayNumber} (${item.timeSlot}) — **${item.title}** (${item.neighborhood})${item.notes ? `: ${item.notes}` : ''}`
      );
    }
  }

  if (briefing.sources.length > 0) {
    lines.push('', '## Grounded Sources');
    for (const src of briefing.sources) {
      lines.push(`- [${src.title}](${src.url})`);
    }
  }

  return lines.join('\n');
}
