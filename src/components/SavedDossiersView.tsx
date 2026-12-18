import React from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import type { DestinationBriefing } from '../types/briefing.ts';

interface SavedDossiersViewProps {
  dossiers: DestinationBriefing[];
  activeBriefingId: string;
  onSelectDossier: (id: string) => void;
  onDeleteDossier: (id: string) => void;
}

export const SavedDossiersView: React.FC<SavedDossiersViewProps> = ({
  dossiers,
  activeBriefingId,
  onSelectDossier,
  onDeleteDossier,
}) => {
  return (
    <section aria-label="Saved destination dossiers" className="mx-auto max-w-[1280px] px-6 py-10">
      <div className="border-b border-[#E4DFD5] pb-5">
        <h1 className="font-display text-3xl font-semibold text-[#181715]">
          Saved Destination Dossiers
        </h1>
        <p className="mt-1 text-sm text-[#5C5852]">
          Switch between curated seasonal briefs and your live search-grounded dossiers.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {dossiers.map((dossier) => {
          const isCurrent = dossier.id === activeBriefingId;
          return (
            <article
              key={dossier.id}
              className={`flex flex-col justify-between rounded-lg border bg-white p-5 ${
                isCurrent ? 'border-[#1E40AF]' : 'border-[#E4DFD5]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#5C5852]">
                  <span>{dossier.countryOrRegion}</span>
                  <span className="font-mono tabular-nums">
                    {dossier.startDate} – {dossier.endDate}
                  </span>
                </div>

                <h2 className="mt-2 font-display text-xl font-semibold text-[#181715]">
                  {dossier.destination}
                </h2>

                <p className="mt-1 text-xs font-medium text-[#5C5852]">
                  {dossier.isSampleDossier ? 'Curated Sample' : 'Live Search Dossier'} ·{' '}
                  {dossier.focus}
                </p>

                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#3F3B36]">
                  {dossier.executiveSummary}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#F0ECE3] pt-3">
                <span className="font-mono text-xs text-[#5C5852] tabular-nums">
                  {dossier.advisories.length} adv · {dossier.seasonalHighlights.length} events ·{' '}
                  {dossier.sources.length} sources
                </span>

                <div className="flex items-center gap-2">
                  {dossiers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteDossier(dossier.id)}
                      aria-label={`Delete ${dossier.destination} dossier`}
                      className="rounded p-1.5 text-[#5C5852] transition-colors hover:bg-[#FEE2E2] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectDossier(dossier.id)}
                    className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isCurrent
                        ? 'bg-[#1E40AF]/10 text-[#1E40AF]'
                        : 'bg-[#181715] text-white hover:bg-[#2C2A27]'
                    }`}
                  >
                    <span>{isCurrent ? 'Active Dossier' : 'Open Dossier'}</span>
                    {!isCurrent && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
