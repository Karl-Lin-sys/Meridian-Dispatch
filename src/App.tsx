import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { TopBar, type WorkspaceSection } from './components/TopBar.tsx';
import { BriefingComposer } from './components/BriefingComposer.tsx';
import { DossierMasthead } from './components/DossierMasthead.tsx';
import { AdvisoriesAndHighlights } from './components/AdvisoriesAndHighlights.tsx';
import { RecommendationsAndFollowUp } from './components/RecommendationsAndFollowUp.tsx';
import { PlannerPanel } from './components/PlannerPanel.tsx';
import { SavedDossiersView } from './components/SavedDossiersView.tsx';
import { SearchLedger } from './components/SearchLedger.tsx';
import { INITIAL_PLANNER_ITEMS, SAMPLE_BRIEFINGS } from './data/sampleBriefings.ts';
import type {
  BriefingRequestPayload,
  DestinationBriefing,
  PlannerItem,
} from './types/briefing.ts';
import { validateBriefingForm } from './utils/briefingParser.ts';

const DOSSIERS_STORAGE_KEY = 'meridian_dispatch_dossiers_v1';
const PLANNER_STORAGE_KEY = 'meridian_dispatch_planner_v1';
const ACTIVE_ID_STORAGE_KEY = 'meridian_dispatch_active_id_v1';

function loadStoredDossiers(): DestinationBriefing[] {
  try {
    const raw = localStorage.getItem(DOSSIERS_STORAGE_KEY);
    if (!raw) return SAMPLE_BRIEFINGS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SAMPLE_BRIEFINGS;
  } catch {
    return SAMPLE_BRIEFINGS;
  }
}

function loadStoredPlanner(): PlannerItem[] {
  try {
    const raw = localStorage.getItem(PLANNER_STORAGE_KEY);
    if (!raw) return INITIAL_PLANNER_ITEMS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_PLANNER_ITEMS;
  } catch {
    return INITIAL_PLANNER_ITEMS;
  }
}

function getDefaultDates(): { startDate: string; endDate: string } {
  const start = new Date();
  const end = new Date(start.getTime() + 4 * 86400000);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

export default function App() {
  const [dossiers, setDossiers] = useState<DestinationBriefing[]>(loadStoredDossiers);
  const [plannerItems, setPlannerItems] = useState<PlannerItem[]>(loadStoredPlanner);
  const [activeId, setActiveId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(ACTIVE_ID_STORAGE_KEY);
      if (saved) return saved;
    } catch {
      // ignore storage errors
    }
    return SAMPLE_BRIEFINGS[0].id;
  });

  const [activeSection, setActiveSection] = useState<WorkspaceSection>('briefing');
  const defaultDates = useMemo(getDefaultDates, []);
  const [form, setForm] = useState<BriefingRequestPayload>({
    destination: '',
    startDate: defaultDates.startDate,
    endDate: defaultDates.endDate,
    focus: 'Balanced',
    travelers: 2,
  });

  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const destinationInputRef = useRef<HTMLInputElement | null>(null);

  const activeBriefing = useMemo(() => {
    return dossiers.find((d) => d.id === activeId) ?? dossiers[0] ?? SAMPLE_BRIEFINGS[0];
  }, [dossiers, activeId]);

  const activePlannerCount = useMemo(
    () => plannerItems.filter((item) => item.briefingId === activeBriefing.id).length,
    [plannerItems, activeBriefing.id]
  );

  useEffect(() => {
    try {
      localStorage.setItem(DOSSIERS_STORAGE_KEY, JSON.stringify(dossiers));
    } catch {
      // ignore quota errors
    }
  }, [dossiers]);

  useEffect(() => {
    try {
      localStorage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(plannerItems));
    } catch {
      // ignore quota errors
    }
  }, [plannerItems]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_ID_STORAGE_KEY, activeBriefing.id);
    } catch {
      // ignore storage errors
    }
  }, [activeBriefing.id]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeSection]);

  async function requestLiveBriefing(payload: BriefingRequestPayload) {
    const validationMsg = validateBriefingForm(payload);
    if (validationMsg) {
      setValidationError(validationMsg);
      return;
    }

    setValidationError(null);
    setApiError(null);
    setIsGenerating(true);

    try {
      const response = await fetch('/api/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (!response.ok) {
        setApiError(data.error || 'Unable to generate live briefing right now.');
        return;
      }

      const nextBriefing = data.briefing as DestinationBriefing;
      setDossiers((prev) => [nextBriefing, ...prev]);
      setActiveId(nextBriefing.id);
      setActiveSection('briefing');
    } catch {
      setApiError('Network failure while connecting to the live briefing service.');
    } finally {
      setIsGenerating(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void requestLiveBriefing(form);
  }

  function handleNewBriefingFocus() {
    setActiveSection('briefing');
    setValidationError(null);
    setTimeout(() => {
      destinationInputRef.current?.focus();
      destinationInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  }

  function handleAddFromBriefing(entry: {
    title: string;
    category: string;
    neighborhood: string;
    notes: string;
    sourceUrl?: string;
  }) {
    setPlannerItems((prev) => {
      const exists = prev.some(
        (p) => p.briefingId === activeBriefing.id && p.title === entry.title
      );
      if (exists) return prev;
      const newItem: PlannerItem = {
        id: `plan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        briefingId: activeBriefing.id,
        dayNumber: 1,
        timeSlot: 'Flexible',
        title: entry.title,
        category: entry.category,
        neighborhood: entry.neighborhood,
        notes: entry.notes,
        sourceUrl: entry.sourceUrl,
        confirmed: false,
      };
      return [...prev, newItem];
    });
  }

  function handleAddCustomPlannerItem(
    custom: Omit<PlannerItem, 'id' | 'briefingId' | 'confirmed'>
  ) {
    const newItem: PlannerItem = {
      ...custom,
      id: `plan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      briefingId: activeBriefing.id,
      confirmed: false,
    };
    setPlannerItems((prev) => [...prev, newItem]);
  }

  function handleUpdatePlannerItem(id: string, patch: Partial<PlannerItem>) {
    setPlannerItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  function handleDeletePlannerItem(id: string) {
    setPlannerItems((prev) => prev.filter((item) => item.id !== id));
  }

  function handleDeleteDossier(id: string) {
    setDossiers((prev) => {
      const next = prev.filter((d) => d.id !== id);
      if (next.length === 0) return SAMPLE_BRIEFINGS;
      if (activeId === id) {
        setActiveId(next[0].id);
      }
      return next;
    });
    setPlannerItems((prev) => prev.filter((p) => p.briefingId !== id));
  }

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#181715]">
      <TopBar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        plannerCount={activePlannerCount}
        savedCount={dossiers.length}
        onNewBriefingClick={handleNewBriefingFocus}
      />

      <BriefingComposer
        form={form}
        onChangeForm={(next) => {
          setForm(next);
          if (validationError) setValidationError(null);
        }}
        onSubmit={handleFormSubmit}
        isLoading={isGenerating}
        validationError={validationError}
        destinationInputRef={destinationInputRef}
      />

      {/* Quick Dossier Switcher Strip */}
      <div className="border-b border-[#E4DFD5] bg-[#FAF8F4]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-6 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-[#5C5852]">
            <span>Active Dossiers:</span>
            {dossiers.map((dossier, idx) => {
              const selected = dossier.id === activeBriefing.id;
              return (
                <React.Fragment key={dossier.id}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(dossier.id);
                      setActiveSection('briefing');
                    }}
                    className={`cursor-pointer transition-colors ${
                      selected
                        ? 'font-semibold text-[#181715] underline decoration-[#1E40AF] decoration-2 underline-offset-4'
                        : 'text-[#5C5852] hover:text-[#181715]'
                    }`}
                  >
                    {dossier.destination}
                  </button>
                </React.Fragment>
              );
            })}
          </div>

          <span className="font-mono text-[11px] text-[#5C5852] tabular-nums">
            {activeBriefing.sources.length} cited sources
          </span>
        </div>
      </div>

      {/* Live Request Error or Loading States */}
      {apiError && (
        <div role="alert" className="border-b border-[#FECACA] bg-[#FEF2F2]">
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-6 py-3 text-sm text-[#991B1B]">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{apiError}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void requestLiveBriefing(form)}
                className="inline-flex items-center gap-1 rounded border border-[#FCA5A5] bg-white px-2.5 py-1 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={() => setApiError(null)}
                aria-label="Dismiss error banner"
                className="rounded p-1 text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {isGenerating && (
        <div
          aria-live="polite"
          className="border-b border-[#BFDBFE] bg-[#EFF6FF]"
        >
          <div className="mx-auto max-w-[1280px] px-6 py-3 text-xs font-medium text-[#1E3A8A]">
            Querying Google Search for current seasonal events, municipal advisories, and cited local venues in {form.destination}...
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeSection === 'briefing' && (
          <>
            <DossierMasthead
              briefing={activeBriefing}
              onOpenCitations={() => setActiveSection('ledger')}
              onOpenPlanner={() => setActiveSection('planner')}
            />
            <AdvisoriesAndHighlights
              advisories={activeBriefing.advisories}
              highlights={activeBriefing.seasonalHighlights}
              plannerItems={plannerItems}
              briefingId={activeBriefing.id}
              onAddToPlanner={handleAddFromBriefing}
            />
            <RecommendationsAndFollowUp
              destination={activeBriefing.destination}
              startDate={activeBriefing.startDate}
              endDate={activeBriefing.endDate}
              briefingId={activeBriefing.id}
              recommendations={activeBriefing.recommendations}
              plannerItems={plannerItems}
              onAddToPlanner={handleAddFromBriefing}
            />
          </>
        )}

        {activeSection === 'planner' && (
          <PlannerPanel
            briefing={activeBriefing}
            items={plannerItems}
            onAddCustomItem={handleAddCustomPlannerItem}
            onUpdateItem={handleUpdatePlannerItem}
            onDeleteItem={handleDeletePlannerItem}
          />
        )}

        {activeSection === 'dossiers' && (
          <SavedDossiersView
            dossiers={dossiers}
            activeBriefingId={activeBriefing.id}
            onSelectDossier={(id) => {
              setActiveId(id);
              setActiveSection('briefing');
            }}
            onDeleteDossier={handleDeleteDossier}
          />
        )}

        {activeSection === 'ledger' && <SearchLedger briefing={activeBriefing} />}
      </main>

      <footer className="border-t border-[#E4DFD5] bg-[#FAF8F4]">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-6 py-6 text-xs text-[#5C5852] sm:flex-row sm:items-center sm:justify-between">
          <p>Meridian Dispatch — Travel & Event Intelligence Workspace</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveSection('ledger')}
              className="hover:text-[#181715] hover:underline cursor-pointer"
            >
              View Citations
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                setDossiers(SAMPLE_BRIEFINGS);
                setPlannerItems(INITIAL_PLANNER_ITEMS);
                setActiveId(SAMPLE_BRIEFINGS[0].id);
                setActiveSection('briefing');
              }}
              className="hover:text-[#181715] hover:underline cursor-pointer"
            >
              Restore Sample Dossiers
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
