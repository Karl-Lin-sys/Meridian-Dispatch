export type AdvisorySeverity = 'alert' | 'watch' | 'clear';

export type RecommendationCategory =
  | 'Dining'
  | 'Culture'
  | 'Outdoors'
  | 'Nightlife'
  | 'Practical';

export type TravelFocus =
  | 'Balanced'
  | 'Culture & Arts'
  | 'Food & Markets'
  | 'Outdoors & Architecture'
  | 'Events & Nightlife';

export interface GroundedSource {
  id: string;
  url: string;
  title: string;
  domain: string;
}

export interface LocalAdvisory {
  id: string;
  title: string;
  category: string;
  severity: AdvisorySeverity;
  summary: string;
  effectiveWindow: string;
  actionRequired: string;
  sourceTitle?: string;
  sourceUrl?: string;
}

export interface SeasonalHighlight {
  id: string;
  title: string;
  dateWindow: string;
  neighborhood: string;
  category: string;
  summary: string;
  bookingTip: string;
  sourceTitle?: string;
  sourceUrl?: string;
}

export interface CitedRecommendation {
  id: string;
  name: string;
  category: RecommendationCategory;
  neighborhood: string;
  bestTime: string;
  summary: string;
  practicalNote: string;
  sourceTitle?: string;
  sourceUrl?: string;
}

export interface WeatherSnapshot {
  temperatureRange: string;
  conditions: string;
  daylightWindow: string;
  packingNote: string;
}

export interface DestinationBriefing {
  id: string;
  destination: string;
  countryOrRegion: string;
  coordinatesLabel: string;
  startDate: string;
  endDate: string;
  focus: TravelFocus;
  generatedAt: string;
  isSampleDossier?: boolean;
  coverImage?: string;
  headline: string;
  executiveSummary: string;
  weather: WeatherSnapshot;
  advisories: LocalAdvisory[];
  seasonalHighlights: SeasonalHighlight[];
  recommendations: CitedRecommendation[];
  sources: GroundedSource[];
  searchQueries: string[];
}

export interface PlannerItem {
  id: string;
  briefingId: string;
  dayNumber: number;
  timeSlot: 'Morning' | 'Afternoon' | 'Evening' | 'Flexible';
  title: string;
  category: string;
  neighborhood: string;
  notes: string;
  sourceUrl?: string;
  confirmed: boolean;
}

export interface BriefingRequestPayload {
  destination: string;
  startDate: string;
  endDate: string;
  focus: TravelFocus;
  travelers: number;
}

export interface FollowUpResponse {
  question: string;
  answer: string;
  sources: GroundedSource[];
  searchQueries: string[];
  answeredAt: string;
}
