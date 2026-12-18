import React, { useMemo, useState } from 'react';
import { Check, ExternalLink, Loader2, Plus, Send } from 'lucide-react';
import type {
  CitedRecommendation,
  FollowUpResponse,
  PlannerItem,
  RecommendationCategory,
} from '../types/briefing.ts';
import { filterRecommendations } from '../utils/briefingParser.ts';

interface RecommendationsAndFollowUpProps {
  destination: string;
  startDate: string;
  endDate: string;
  briefingId: string;
  recommendations: CitedRecommendation[];
  plannerItems: PlannerItem[];
  onAddToPlanner: (item: {
    title: string;
    category: string;
    neighborhood: string;
    notes: string;
    sourceUrl?: string;
  }) => void;
}

const CATEGORIES: Array<'All' | RecommendationCategory> = [
  'All',
  'Dining',
  'Culture',
  'Outdoors',
  'Nightlife',
  'Practical',
];

export const RecommendationsAndFollowUp: React.FC<RecommendationsAndFollowUpProps> = ({
  destination,
  startDate,
  endDate,
  briefingId,
  recommendations,
  plannerItems,
  onAddToPlanner,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | RecommendationCategory>('All');
  const [filterText, setFilterText] = useState('');

  const [question, setQuestion] = useState('');
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const [followUpError, setFollowUpError] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpResponse[]>([]);

  const filteredRecs = useMemo(
    () => filterRecommendations(recommendations, selectedCategory, filterText),
    [recommendations, selectedCategory, filterText]
  );

  const isPlanned = (name: string) =>
    plannerItems.some((p) => p.briefingId === briefingId && p.title === name);

  async function handleFollowUpSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) {
      setFollowUpError('Enter a specific question to verify via Google Search.');
      return;
    }
    setFollowUpError(null);
    setFollowUpLoading(true);
    try {
      const response = await fetch('/api/briefing/follow-up', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination,
          startDate,
          endDate,
          question: trimmed,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setFollowUpError(data.error || 'Could not complete live follow-up check.');
        return;
      }
      setFollowUps((prev) => [data as FollowUpResponse, ...prev]);
      setQuestion('');
    } catch {
      setFollowUpError('Network error while checking live search sources.');
    } finally {
      setFollowUpLoading(false);
    }
  }

  return (
    <section
      aria-label="Cited recommendations and live follow-up"
      className="border-t border-[#E4DFD5] bg-[#F2EFE9]/45"
    >
      <div className="mx-auto max-w-[1280px] px-6 py-10">
        {/* Recommendations Header & Filters */}
        <div className="flex flex-col gap-4 border-b border-[#E4DFD5] pb-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#181715]">
              03. Cited Recommendations
            </h2>
            <p className="mt-1 text-sm text-[#5C5852]">
              Verified places and logistics for {destination}, filterable by category or district.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div
              role="tablist"
              aria-label="Filter recommendations by category"
              className="flex flex-wrap items-center gap-1 rounded-md border border-[#D8D1C5] bg-white p-1"
            >
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#181715] text-white'
                        : 'text-[#5C5852] hover:text-[#181715]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="sm:w-52">
              <label htmlFor="rec-filter-input" className="sr-only">
                Filter recommendations by name or district
              </label>
              <input
                id="rec-filter-input"
                type="search"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter district or venue..."
                className="w-full rounded-md border border-[#D8D1C5] bg-white px-3 py-1.5 text-xs text-[#181715] placeholder:text-[#8B847B] focus:border-[#1E40AF] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Recommendations Grid */}
        {filteredRecs.length === 0 ? (
          <div className="mt-6 rounded-lg border border-[#E4DFD5] bg-white p-6 text-center">
            <p className="text-sm text-[#5C5852]">
              No recommendations match the current filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setFilterText('');
              }}
              className="mt-2 text-xs font-semibold text-[#1E40AF] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredRecs.map((rec) => {
              const added = isPlanned(rec.name);
              return (
                <article
                  key={rec.id}
                  className="flex flex-col justify-between rounded-lg border border-[#E4DFD5] bg-white p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5852]">
                      <span className="font-semibold text-[#181715]">{rec.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{rec.neighborhood}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{rec.bestTime}</span>
                    </div>

                    <h3 className="mt-2 text-lg font-semibold text-[#181715]">{rec.name}</h3>

                    <p className="mt-1.5 text-sm leading-relaxed text-[#3F3B36]">{rec.summary}</p>

                    <p className="mt-2.5 text-xs text-[#5C5852]">
                      <span className="font-semibold text-[#181715]">Field Note: </span>
                      {rec.practicalNote}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#F0ECE3] pt-3">
                    {rec.sourceUrl ? (
                      <a
                        href={rec.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 truncate text-xs font-medium text-[#1E40AF] hover:underline"
                      >
                        <span className="truncate">{rec.sourceTitle || 'Cited Source'}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-[#8B847B]">Field verified</span>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        onAddToPlanner({
                          title: rec.name,
                          category: rec.category,
                          neighborhood: rec.neighborhood,
                          notes: `${rec.bestTime} — ${rec.practicalNote}`,
                          sourceUrl: rec.sourceUrl,
                        })
                      }
                      disabled={added}
                      aria-label={
                        added ? `${rec.name} already in planner` : `Add ${rec.name} to planner`
                      }
                      className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        added
                          ? 'border-[#15803D]/30 bg-[#15803D]/10 text-[#15803D] cursor-default'
                          : 'border-[#D8D1C5] bg-[#FAF8F4] text-[#181715] hover:border-[#1E40AF] hover:text-[#1E40AF]'
                      }`}
                    >
                      {added ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>In Planner</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add to Planner</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Live Grounded Follow-Up Desk */}
        <div className="mt-10 rounded-lg border border-[#E4DFD5] bg-white p-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <h3 className="font-display text-xl font-semibold text-[#181715]">
              Ask Live Search Desk
            </h3>
            <span className="text-xs text-[#5C5852]">
              Queries real-time web results for {destination} ({startDate} – {endDate})
            </span>
          </div>

          <form onSubmit={handleFollowUpSubmit} noValidate className="mt-4 flex flex-col gap-3 sm:flex-row">
            <label htmlFor="followup-question-input" className="sr-only">
              Ask a live search question about {destination}
            </label>
            <input
              id="followup-question-input"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`e.g., Are major museums in ${destination} open on Dec 24, or any transit strikes?`}
              className="flex-1 rounded-md border border-[#D8D1C5] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#181715] placeholder:text-[#8B847B] focus:border-[#1E40AF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/20"
            />
            <button
              type="submit"
              disabled={followUpLoading}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#1E40AF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E3A8A] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {followUpLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Verify Live</span>
                </>
              )}
            </button>
          </form>

          {followUpError && (
            <p role="alert" className="mt-2.5 text-xs font-semibold text-[#B91C1C]">
              {followUpError}
            </p>
          )}

          {followUps.length > 0 && (
            <ul className="mt-6 space-y-4 border-t border-[#E4DFD5] pt-5">
              {followUps.map((item, idx) => (
                <li key={`${item.answeredAt}-${idx}`} className="space-y-2 border-b border-[#F0ECE3] pb-4 last:border-b-0 last:pb-0">
                  <p className="text-sm font-semibold text-[#181715]">Q: {item.question}</p>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#3F3B36]">
                    {item.answer}
                  </p>
                  {item.sources.length > 0 && (
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                      <span className="font-medium text-[#5C5852]">Cited sources:</span>
                      {item.sources.map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#1E40AF] hover:underline"
                        >
                          <span>{src.title}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};
