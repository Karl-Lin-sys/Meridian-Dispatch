import React from 'react';
import { Loader2, Search } from 'lucide-react';
import type { BriefingRequestPayload, TravelFocus } from '../types/briefing.ts';

interface BriefingComposerProps {
  form: BriefingRequestPayload;
  onChangeForm: (next: BriefingRequestPayload) => void;
  onSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  validationError: string | null;
  destinationInputRef: React.RefObject<HTMLInputElement | null>;
}

const TRAVEL_FOCUSES: TravelFocus[] = [
  'Balanced',
  'Culture & Arts',
  'Food & Markets',
  'Outdoors & Architecture',
  'Events & Nightlife',
];

const QUICK_DESTINATIONS = ['Tokyo, Japan', 'Montreal, Canada', 'Reykjavik, Iceland', 'Rome, Italy'];

export const BriefingComposer: React.FC<BriefingComposerProps> = ({
  form,
  onChangeForm,
  onSubmit,
  isLoading,
  validationError,
  destinationInputRef,
}) => {
  return (
    <section
      aria-label="Live destination briefing query"
      className="border-b border-[#E4DFD5] bg-[#F2EFE9]/70"
    >
      <div className="mx-auto max-w-[1280px] px-6 py-5">
        <form onSubmit={onSubmit} noValidate className="space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
            <div className="md:col-span-4">
              <label
                htmlFor="destination-input"
                className="mb-1.5 block text-xs font-semibold text-[#5C5852]"
              >
                Destination City or Region
              </label>
              <input
                ref={destinationInputRef}
                id="destination-input"
                type="text"
                value={form.destination}
                onChange={(e) => onChangeForm({ ...form, destination: e.target.value })}
                placeholder="e.g., Tokyo, Montreal, Reykjavik"
                className="w-full rounded-md border border-[#D8D1C5] bg-white px-3.5 py-2.5 text-sm text-[#181715] placeholder:text-[#8B847B] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/20"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="start-date-input"
                className="mb-1.5 block text-xs font-semibold text-[#5C5852]"
              >
                Arrival
              </label>
              <input
                id="start-date-input"
                type="date"
                value={form.startDate}
                onChange={(e) => onChangeForm({ ...form, startDate: e.target.value })}
                className="w-full rounded-md border border-[#D8D1C5] bg-white px-3 py-2.5 font-mono text-xs text-[#181715] tabular-nums focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/20"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="end-date-input"
                className="mb-1.5 block text-xs font-semibold text-[#5C5852]"
              >
                Departure
              </label>
              <input
                id="end-date-input"
                type="date"
                value={form.endDate}
                onChange={(e) => onChangeForm({ ...form, endDate: e.target.value })}
                className="w-full rounded-md border border-[#D8D1C5] bg-white px-3 py-2.5 font-mono text-xs text-[#181715] tabular-nums focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/20"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="focus-select"
                className="mb-1.5 block text-xs font-semibold text-[#5C5852]"
              >
                Briefing Focus
              </label>
              <select
                id="focus-select"
                value={form.focus}
                onChange={(e) => onChangeForm({ ...form, focus: e.target.value as TravelFocus })}
                className="w-full rounded-md border border-[#D8D1C5] bg-white px-3 py-2.5 text-sm text-[#181715] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/20"
              >
                {TRAVEL_FOCUSES.map((focusOption) => (
                  <option key={focusOption} value={focusOption}>
                    {focusOption}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-[#181715] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2C2A27] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Checking Web...</span>
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" aria-hidden="true" />
                    <span>Check Live Brief</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C5852]">
              <span>Live destination presets:</span>
              {QUICK_DESTINATIONS.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => onChangeForm({ ...form, destination: city })}
                  className="font-medium text-[#1E40AF] hover:underline cursor-pointer"
                >
                  {city}
                </button>
              ))}
            </div>

            {validationError && (
              <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                {validationError}
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
};
