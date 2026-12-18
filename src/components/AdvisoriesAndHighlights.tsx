import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ExternalLink,
  Info,
  Plus,
} from 'lucide-react';
import type {
  AdvisorySeverity,
  LocalAdvisory,
  PlannerItem,
  SeasonalHighlight,
} from '../types/briefing.ts';
import { sortAdvisoriesBySeverity } from '../utils/briefingParser.ts';

interface AdvisoriesAndHighlightsProps {
  advisories: LocalAdvisory[];
  highlights: SeasonalHighlight[];
  plannerItems: PlannerItem[];
  briefingId: string;
  onAddToPlanner: (item: {
    title: string;
    category: string;
    neighborhood: string;
    notes: string;
    sourceUrl?: string;
  }) => void;
}

const SEVERITY_CONFIG: Record<
  AdvisorySeverity,
  { label: string; textClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  alert: {
    label: 'Alert',
    textClass: 'text-[#B91C1C]',
    Icon: AlertTriangle,
  },
  watch: {
    label: 'Watch',
    textClass: 'text-[#B45309]',
    Icon: Info,
  },
  clear: {
    label: 'Clear',
    textClass: 'text-[#15803D]',
    Icon: CheckCircle2,
  },
};

export const AdvisoriesAndHighlights: React.FC<AdvisoriesAndHighlightsProps> = ({
  advisories,
  highlights,
  plannerItems,
  briefingId,
  onAddToPlanner,
}) => {
  const orderedAdvisories = useMemo(() => sortAdvisoriesBySeverity(advisories), [advisories]);

  const isPlanned = (title: string) =>
    plannerItems.some((p) => p.briefingId === briefingId && p.title === title);

  return (
    <section
      aria-label="Local advisories and seasonal highlights"
      className="mx-auto max-w-[1280px] px-6 py-10"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left Column: Local Advisories (5 cols) */}
        <div className="lg:col-span-5">
          <div className="flex items-baseline justify-between border-b border-[#E4DFD5] pb-3">
            <h2 className="font-display text-2xl font-semibold text-[#181715]">
              01. Local Advisories
            </h2>
            <span className="font-mono text-xs text-[#5C5852] tabular-nums">
              {advisories.length} active checks
            </span>
          </div>

          {advisories.length === 0 ? (
            <p className="mt-5 text-sm text-[#5C5852]">
              No active transit, weather, or venue advisories were flagged for this window.
            </p>
          ) : (
            <ul className="mt-5 space-y-4">
              {orderedAdvisories.map((adv) => {
                const sev = SEVERITY_CONFIG[adv.severity];
                const SeverityIcon = sev.Icon;
                return (
                  <li
                    key={adv.id}
                    className="rounded-lg border border-[#E4DFD5] bg-white p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className={`inline-flex items-center gap-1.5 font-semibold ${sev.textClass}`}>
                        <SeverityIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{sev.label}</span>
                      </span>
                      <span className="text-[#5C5852]">
                        {adv.category} <span aria-hidden="true">·</span>{' '}
                        <span className="font-mono tabular-nums">{adv.effectiveWindow}</span>
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-base font-semibold leading-snug text-[#181715]">
                      {adv.title}
                    </h3>

                    <p className="mt-1.5 text-sm leading-relaxed text-[#3F3B36]">{adv.summary}</p>

                    <div className="mt-3 border-t border-[#F0ECE3] pt-3 text-xs text-[#3F3B36]">
                      <span className="font-semibold text-[#181715]">Action: </span>
                      <span>{adv.actionRequired}</span>
                    </div>

                    {adv.sourceUrl && (
                      <div className="mt-2.5">
                        <a
                          href={adv.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF] hover:underline"
                        >
                          <span>{adv.sourceTitle || 'Official Source'}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right Column: Seasonal Highlights & Events (7 cols) */}
        <div className="lg:col-span-7">
          <div className="flex items-baseline justify-between border-b border-[#E4DFD5] pb-3">
            <h2 className="font-display text-2xl font-semibold text-[#181715]">
              02. Seasonal Highlights & Events
            </h2>
            <span className="font-mono text-xs text-[#5C5852] tabular-nums">
              {highlights.length} timely items
            </span>
          </div>

          {highlights.length === 0 ? (
            <p className="mt-5 text-sm text-[#5C5852]">
              No time-bounded seasonal events returned for this query. Try expanding your date window or asking a follow-up below.
            </p>
          ) : (
            <ul className="mt-5 divide-y divide-[#E4DFD5] rounded-lg border border-[#E4DFD5] bg-white">
              {highlights.map((hl) => {
                const added = isPlanned(hl.title);
                return (
                  <li key={hl.id} className="p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5852]">
                          <span>{hl.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{hl.dateWindow}</span>
                          <span aria-hidden="true">·</span>
                          <span>{hl.neighborhood}</span>
                        </div>

                        <h3 className="text-base font-semibold text-[#181715]">{hl.title}</h3>

                        <p className="text-sm leading-relaxed text-[#3F3B36]">{hl.summary}</p>

                        <p className="text-xs text-[#5C5852]">
                          <span className="font-semibold text-[#181715]">Timing & Booking: </span>
                          {hl.bookingTip}
                        </p>

                        {hl.sourceUrl && (
                          <div className="pt-1">
                            <a
                              href={hl.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF] hover:underline"
                            >
                              <span>{hl.sourceTitle || 'Event Source'}</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          </div>
                        )}
                      </div>

                      <div className="shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onAddToPlanner({
                              title: hl.title,
                              category: hl.category,
                              neighborhood: hl.neighborhood,
                              notes: `${hl.dateWindow} — ${hl.bookingTip}`,
                              sourceUrl: hl.sourceUrl,
                            })
                          }
                          disabled={added}
                          aria-label={
                            added ? `${hl.title} already in planner` : `Add ${hl.title} to planner`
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
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};
