import React from 'react';
import { ExternalLink, Search } from 'lucide-react';
import type { DestinationBriefing } from '../types/briefing.ts';

interface SearchLedgerProps {
  briefing: DestinationBriefing;
}

export const SearchLedger: React.FC<SearchLedgerProps> = ({ briefing }) => {
  return (
    <section aria-label="Search grounding citations ledger" className="mx-auto max-w-[1280px] px-6 py-10">
      <div className="border-b border-[#E4DFD5] pb-5">
        <p className="font-mono text-xs text-[#5C5852]">
          {briefing.destination} · {briefing.isSampleDossier ? 'Curated Citations' : 'Live Google Search Grounding'}
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-[#181715]">
          Search Queries & Cited Sources
        </h1>
        <p className="mt-1 text-sm text-[#5C5852]">
          Every advisory, seasonal highlight, and recommendation is anchored to verifiable external references.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="font-display text-xl font-semibold text-[#181715]">
            Search Queries Executed
          </h2>
          {briefing.searchQueries.length === 0 ? (
            <p className="mt-3 text-sm text-[#5C5852]">
              No explicit search query strings were returned for this dossier.
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {briefing.searchQueries.map((q) => (
                <li
                  key={q}
                  className="flex items-center gap-2.5 rounded-md border border-[#E4DFD5] bg-white px-3.5 py-2.5 text-xs text-[#181715]"
                >
                  <Search className="h-3.5 w-3.5 shrink-0 text-[#5C5852]" aria-hidden="true" />
                  <span className="font-mono">{q}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-7">
          <h2 className="font-display text-xl font-semibold text-[#181715]">
            Cited Web References ({briefing.sources.length})
          </h2>
          {briefing.sources.length === 0 ? (
            <p className="mt-3 text-sm text-[#5C5852]">
              No external URLs were attached to this briefing yet. Run a live search check above to gather fresh citations.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#E4DFD5] rounded-lg border border-[#E4DFD5] bg-white">
              {briefing.sources.map((src, index) => (
                <li key={src.url} className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[#5C5852]">
                      <span className="font-mono tabular-nums">[{index + 1}]</span>
                      <span>{src.domain}</span>
                    </div>
                    <p className="mt-0.5 truncate text-sm font-medium text-[#181715]">
                      {src.title}
                    </p>
                  </div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-[#D8D1C5] bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-[#1E40AF] hover:border-[#1E40AF] whitespace-nowrap shrink-0"
                  >
                    <span>Visit</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};
