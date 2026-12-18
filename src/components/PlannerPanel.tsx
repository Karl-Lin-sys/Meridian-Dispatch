import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Plus, Trash2 } from 'lucide-react';
import type { DestinationBriefing, PlannerItem } from '../types/briefing.ts';
import {
  formatBriefingAsMarkdown,
  formatTripDayLabel,
  getTripDayCount,
} from '../utils/briefingParser.ts';

interface PlannerPanelProps {
  briefing: DestinationBriefing;
  items: PlannerItem[];
  onAddCustomItem: (item: Omit<PlannerItem, 'id' | 'briefingId' | 'confirmed'>) => void;
  onUpdateItem: (id: string, patch: Partial<PlannerItem>) => void;
  onDeleteItem: (id: string) => void;
}

const TIME_SLOTS: Array<PlannerItem['timeSlot']> = ['Morning', 'Afternoon', 'Evening', 'Flexible'];

export const PlannerPanel: React.FC<PlannerPanelProps> = ({
  briefing,
  items,
  onAddCustomItem,
  onUpdateItem,
  onDeleteItem,
}) => {
  const dayCount = useMemo(
    () => getTripDayCount(briefing.startDate, briefing.endDate),
    [briefing.startDate, briefing.endDate]
  );

  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');
  const [customTitle, setCustomTitle] = useState('');
  const [customDay, setCustomDay] = useState(1);
  const [customSlot, setCustomSlot] = useState<PlannerItem['timeSlot']>('Morning');
  const [customDistrict, setCustomDistrict] = useState('');
  const [customNotes, setCustomNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);

  const briefingItems = useMemo(
    () =>
      items
        .filter((i) => i.briefingId === briefing.id)
        .sort((a, b) => a.dayNumber - b.dayNumber || TIME_SLOTS.indexOf(a.timeSlot) - TIME_SLOTS.indexOf(b.timeSlot)),
    [items, briefing.id]
  );

  const visibleItems = useMemo(
    () =>
      selectedDay === 'all'
        ? briefingItems
        : briefingItems.filter((item) => item.dayNumber === selectedDay),
    [briefingItems, selectedDay]
  );

  const confirmedCount = briefingItems.filter((i) => i.confirmed).length;

  function handleAddCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customTitle.trim()) {
      setFormError('Enter an activity or venue title before adding to your schedule.');
      return;
    }
    setFormError(null);
    onAddCustomItem({
      dayNumber: customDay,
      timeSlot: customSlot,
      title: customTitle.trim(),
      category: 'Custom',
      neighborhood: customDistrict.trim() || briefing.destination,
      notes: customNotes.trim(),
    });
    setCustomTitle('');
    setCustomDistrict('');
    setCustomNotes('');
  }

  async function handleCopyMarkdown() {
    const md = formatBriefingAsMarkdown(briefing, items);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMarkdown(true);
      setTimeout(() => setCopiedMarkdown(false), 2000);
    } catch {
      setCopiedMarkdown(false);
    }
  }

  function handleDownloadMarkdown() {
    const md = formatBriefingAsMarkdown(briefing, items);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${briefing.destination.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-briefing.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <section
      aria-label="Itinerary planner"
      className="mx-auto max-w-[1280px] px-6 py-10"
    >
      <div className="flex flex-col gap-4 border-b border-[#E4DFD5] pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-xs text-[#5C5852] tabular-nums">
            {briefing.destination} · {briefing.startDate} to {briefing.endDate}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#181715]">
            Itinerary & Briefing Schedule
          </h1>
          <p className="mt-1 text-sm text-[#5C5852] tabular-nums">
            {briefingItems.length} scheduled stops · {confirmedCount} confirmed
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D1C5] bg-white px-3.5 py-2 text-xs font-semibold text-[#181715] transition-colors hover:border-[#1E40AF] hover:text-[#1E40AF] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedMarkdown ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                <span>Copied Markdown</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Briefing</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#181715] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2C2A27] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export .md</span>
          </button>
        </div>
      </div>

      {/* Day Filter Bar */}
      <div className="mt-6 flex flex-wrap items-center gap-1.5 border-b border-[#E4DFD5] pb-4">
        <button
          type="button"
          onClick={() => setSelectedDay('all')}
          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedDay === 'all'
              ? 'bg-[#1E40AF] text-white'
              : 'border border-[#E4DFD5] bg-white text-[#5C5852] hover:text-[#181715]'
          }`}
        >
          All Days ({briefingItems.length})
        </button>

        {Array.from({ length: dayCount }, (_, i) => i + 1).map((dayNum) => {
          const count = briefingItems.filter((item) => item.dayNumber === dayNum).length;
          const active = selectedDay === dayNum;
          return (
            <button
              key={dayNum}
              type="button"
              onClick={() => setSelectedDay(dayNum)}
              className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors tabular-nums whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#1E40AF] text-white'
                  : 'border border-[#E4DFD5] bg-white text-[#5C5852] hover:text-[#181715]'
              }`}
            >
              {formatTripDayLabel(briefing.startDate, dayNum)} ({count})
            </button>
          );
        })}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Scheduled Stops List (8 cols) */}
        <div className="lg:col-span-8">
          {visibleItems.length === 0 ? (
            <div className="rounded-lg border border-[#E4DFD5] bg-white p-8 text-center">
              <h2 className="font-display text-xl font-semibold text-[#181715]">
                No Stops Scheduled Yet
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#5C5852]">
                Pin seasonal highlights or cited recommendations directly from the Briefing Desk, or add a custom entry using the form.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {visibleItems.map((item) => (
                <li
                  key={item.id}
                  className="rounded-lg border border-[#E4DFD5] bg-white p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                      <input
                        id={`confirm-${item.id}`}
                        type="checkbox"
                        checked={item.confirmed}
                        onChange={(e) => onUpdateItem(item.id, { confirmed: e.target.checked })}
                        aria-label={`Mark ${item.title} as confirmed`}
                        className="mt-1 h-4 w-4 rounded border-[#D8D1C5] text-[#1E40AF] focus:ring-[#1E40AF] cursor-pointer"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5852]">
                          <span className="font-mono font-semibold text-[#181715] tabular-nums">
                            {formatTripDayLabel(briefing.startDate, item.dayNumber)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.timeSlot}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.neighborhood}</span>
                          <span aria-hidden="true">·</span>
                          <span className={item.confirmed ? 'font-semibold text-[#15803D]' : 'text-[#5C5852]'}>
                            {item.confirmed ? 'Confirmed' : 'Tentative'}
                          </span>
                        </div>

                        <label
                          htmlFor={`confirm-${item.id}`}
                          className={`mt-1 block text-base font-semibold cursor-pointer ${
                            item.confirmed ? 'text-[#3F3B36]' : 'text-[#181715]'
                          }`}
                        >
                          {item.title}
                        </label>

                        {item.notes && (
                          <p className="mt-1 text-xs leading-relaxed text-[#5C5852]">
                            {item.notes}
                          </p>
                        )}

                        {item.sourceUrl && (
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF] hover:underline"
                          >
                            <span>Reference Link</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label={`Change day for ${item.title}`}
                        value={item.dayNumber}
                        onChange={(e) =>
                          onUpdateItem(item.id, { dayNumber: Number(e.target.value) })
                        }
                        className="rounded border border-[#D8D1C5] bg-[#FAF8F4] px-2 py-1 font-mono text-xs text-[#181715] tabular-nums"
                      >
                        {Array.from({ length: dayCount }, (_, i) => i + 1).map((d) => (
                          <option key={d} value={d}>
                            Day {d}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label={`Change time slot for ${item.title}`}
                        value={item.timeSlot}
                        onChange={(e) =>
                          onUpdateItem(item.id, {
                            timeSlot: e.target.value as PlannerItem['timeSlot'],
                          })
                        }
                        className="rounded border border-[#D8D1C5] bg-[#FAF8F4] px-2 py-1 text-xs text-[#181715]"
                      >
                        {TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        aria-label={`Remove ${item.title} from planner`}
                        className="rounded p-1.5 text-[#5C5852] transition-colors hover:bg-[#FEE2E2] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Add Custom Stop Form (4 cols) */}
        <aside className="lg:col-span-4">
          <form
            onSubmit={handleAddCustomSubmit}
            noValidate
            className="rounded-lg border border-[#E4DFD5] bg-white p-5 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold text-[#181715]">
              Add Custom Stop
            </h2>

            <div>
              <label htmlFor="custom-stop-title" className="mb-1 block text-xs font-semibold text-[#5C5852]">
                Activity or Venue
              </label>
              <input
                id="custom-stop-title"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g., Morning espresso & walk"
                className="w-full rounded-md border border-[#D8D1C5] bg-[#FAF8F4] px-3 py-2 text-sm text-[#181715] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="custom-stop-day" className="mb-1 block text-xs font-semibold text-[#5C5852]">
                  Day
                </label>
                <select
                  id="custom-stop-day"
                  value={customDay}
                  onChange={(e) => setCustomDay(Number(e.target.value))}
                  className="w-full rounded-md border border-[#D8D1C5] bg-[#FAF8F4] px-3 py-2 font-mono text-xs text-[#181715] tabular-nums"
                >
                  {Array.from({ length: dayCount }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      Day {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="custom-stop-slot" className="mb-1 block text-xs font-semibold text-[#5C5852]">
                  Time Window
                </label>
                <select
                  id="custom-stop-slot"
                  value={customSlot}
                  onChange={(e) => setCustomSlot(e.target.value as PlannerItem['timeSlot'])}
                  className="w-full rounded-md border border-[#D8D1C5] bg-[#FAF8F4] px-3 py-2 text-xs text-[#181715]"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="custom-stop-district" className="mb-1 block text-xs font-semibold text-[#5C5852]">
                District / Neighborhood
              </label>
              <input
                id="custom-stop-district"
                type="text"
                value={customDistrict}
                onChange={(e) => setCustomDistrict(e.target.value)}
                placeholder="e.g., Central Station"
                className="w-full rounded-md border border-[#D8D1C5] bg-[#FAF8F4] px-3 py-2 text-sm text-[#181715] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="custom-stop-notes" className="mb-1 block text-xs font-semibold text-[#5C5852]">
                Logistics Notes
              </label>
              <textarea
                id="custom-stop-notes"
                rows={2}
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="Reservation ID, transit line, or opening hours"
                className="w-full rounded-md border border-[#D8D1C5] bg-[#FAF8F4] px-3 py-2 text-sm text-[#181715] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
              />
            </div>

            {formError && (
              <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E3A8A] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add to Schedule</span>
            </button>
          </form>
        </aside>
      </div>
    </section>
  );
};
