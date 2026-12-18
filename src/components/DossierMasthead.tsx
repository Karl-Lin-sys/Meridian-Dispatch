import React, { useState } from 'react';
import { Compass } from 'lucide-react';
import type { DestinationBriefing } from '../types/briefing.ts';

interface DossierMastheadProps {
  briefing: DestinationBriefing;
  onOpenCitations: () => void;
  onOpenPlanner: () => void;
}

export const DossierMasthead: React.FC<DossierMastheadProps> = ({
  briefing,
  onOpenCitations,
  onOpenPlanner,
}) => {
  const [imageFailed, setImageFailed] = useState(false);
  const showPhoto = Boolean(briefing.coverImage) && !imageFailed;

  const formattedDate = new Date(briefing.generatedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <section aria-label="Destination overview" className="border-b border-[#E4DFD5] bg-[#FAF8F4]">
      <div className="mx-auto max-w-[1280px] px-6 py-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Editorial Lead Column */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#5C5852]">
                <span>{briefing.countryOrRegion}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{briefing.coordinatesLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {briefing.startDate} to {briefing.endDate}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {briefing.isSampleDossier
                    ? 'Curated Sample Dossier'
                    : `Live Search Grounded (${formattedDate})`}
                </span>
              </div>

              <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-[#181715] sm:text-4xl lg:text-[2.65rem]">
                {briefing.headline}
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#3F3B36]">
                {briefing.executiveSummary}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-6 border-t border-[#E4DFD5] pt-4 text-xs">
              <div className="flex items-center gap-2 text-[#5C5852]">
                <span>Focus:</span>
                <strong className="font-semibold text-[#181715]">{briefing.focus}</strong>
              </div>
              <span aria-hidden="true" className="text-[#D8D1C5]">
                |
              </span>
              <button
                type="button"
                onClick={onOpenCitations}
                className="font-semibold text-[#1E40AF] hover:underline tabular-nums cursor-pointer"
              >
                {briefing.sources.length} Verified Citations
              </button>
              <span aria-hidden="true" className="text-[#D8D1C5]">
                |
              </span>
              <button
                type="button"
                onClick={onOpenPlanner}
                className="font-semibold text-[#181715] hover:text-[#1E40AF] hover:underline cursor-pointer"
              >
                Open Trip Schedule
              </button>
            </div>
          </div>

          {/* Right Media Column */}
          <div className="lg:col-span-5">
            {showPhoto ? (
              <figure className="relative h-64 overflow-hidden rounded-lg border border-[#E4DFD5] bg-[#EBE6DF] lg:h-full lg:min-h-[280px]">
                <img
                  src={briefing.coverImage}
                  alt={`${briefing.destination} seasonal editorial street scene`}
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent"
                />
                <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 text-white">
                  <div>
                    <p className="font-display text-lg font-medium leading-snug">
                      {briefing.destination}
                    </p>
                    <p className="font-mono text-[11px] text-white/85 tabular-nums">
                      {briefing.coordinatesLabel}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-white/90 tabular-nums">
                    {briefing.advisories.length} advisories · {briefing.seasonalHighlights.length}{' '}
                    highlights
                  </span>
                </figcaption>
              </figure>
            ) : (
              <div className="flex h-full min-h-[260px] flex-col justify-between rounded-lg border border-[#E4DFD5] bg-[#F2EFE9] p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs text-[#5C5852] tabular-nums">
                      {briefing.coordinatesLabel}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold text-[#181715]">
                      {briefing.destination}
                    </h2>
                    <p className="text-sm text-[#5C5852]">{briefing.countryOrRegion}</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#D8D1C5] bg-white text-[#1E40AF]">
                    <Compass className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>

                {/* Clean cartographic coordinate grid illustration */}
                <svg
                  viewBox="0 0 360 110"
                  aria-hidden="true"
                  className="my-4 w-full text-[#D8D1C5]"
                  fill="none"
                >
                  <line x1="0" y1="25" x2="360" y2="25" stroke="currentColor" strokeWidth="1" />
                  <line x1="0" y1="55" x2="360" y2="55" stroke="currentColor" strokeWidth="1" />
                  <line x1="0" y1="85" x2="360" y2="85" stroke="currentColor" strokeWidth="1" />
                  <line x1="60" y1="0" x2="60" y2="110" stroke="currentColor" strokeWidth="1" />
                  <line x1="180" y1="0" x2="180" y2="110" stroke="currentColor" strokeWidth="1" />
                  <line x1="300" y1="0" x2="300" y2="110" stroke="currentColor" strokeWidth="1" />
                  <circle cx="180" cy="55" r="24" stroke="#1E40AF" strokeWidth="1.25" strokeDasharray="4 4" />
                  <circle cx="180" cy="55" r="5" fill="#1E40AF" />
                </svg>

                <div className="flex items-center justify-between border-t border-[#D8D1C5] pt-3 font-mono text-xs text-[#5C5852] tabular-nums">
                  <span>{briefing.advisories.length} Local Advisories</span>
                  <span>{briefing.seasonalHighlights.length} Seasonal Events</span>
                  <span>{briefing.sources.length} Web Sources</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 4-Column Operational Weather & Daylight Strip */}
        <dl className="mt-8 grid grid-cols-1 divide-y divide-[#E4DFD5] rounded-lg border border-[#E4DFD5] bg-white sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
          <div className="p-4">
            <dt className="text-xs font-medium text-[#5C5852]">Seasonal Temperature</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-[#181715] tabular-nums">
              {briefing.weather.temperatureRange}
            </dd>
          </div>
          <div className="p-4">
            <dt className="text-xs font-medium text-[#5C5852]">Conditions</dt>
            <dd className="mt-1 text-sm font-medium text-[#181715]">
              {briefing.weather.conditions}
            </dd>
          </div>
          <div className="p-4">
            <dt className="text-xs font-medium text-[#5C5852]">Daylight Window</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-[#181715] tabular-nums">
              {briefing.weather.daylightWindow}
            </dd>
          </div>
          <div className="p-4">
            <dt className="text-xs font-medium text-[#5C5852]">Packing Note</dt>
            <dd className="mt-1 text-sm text-[#3F3B36]">{briefing.weather.packingNote}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
};
