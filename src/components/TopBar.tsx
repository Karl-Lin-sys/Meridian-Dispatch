import React from 'react';

export type WorkspaceSection = 'briefing' | 'planner' | 'dossiers' | 'ledger';

interface TopBarProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  plannerCount: number;
  savedCount: number;
  onNewBriefingClick: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onSelectSection,
  plannerCount,
  savedCount,
  onNewBriefingClick,
}) => {
  const navItems: Array<{ id: WorkspaceSection; label: string }> = [
    { id: 'briefing', label: 'Briefing Desk' },
    { id: 'planner', label: `Planner (${plannerCount})` },
    { id: 'dossiers', label: `Dossiers (${savedCount})` },
    { id: 'ledger', label: 'Citations' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#E4DFD5] bg-[#FAF8F4]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-4">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectSection('briefing');
          }}
          className="font-display text-xl font-semibold tracking-tight text-[#181715] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E40AF]"
        >
          Meridian Dispatch
        </a>

        <nav aria-label="Primary workspace navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E40AF] ${
                  isActive
                    ? 'text-[#181715] underline decoration-[#1E40AF] decoration-2 underline-offset-8'
                    : 'text-[#5C5852] hover:text-[#181715]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewBriefingClick}
            className="rounded-md bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E3A8A] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
          >
            New Briefing
          </button>
        </div>
      </div>

      {/* Mobile compact secondary strip */}
      <nav
        aria-label="Mobile workspace navigation"
        className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-[#E4DFD5] px-4 py-2"
      >
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'text-[#1E40AF] underline decoration-2 underline-offset-4'
                  : 'text-[#5C5852]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
