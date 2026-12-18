import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBriefingFromModelOutput,
  extractGroundingFromSteps,
  extractJsonObjectFromText,
  filterRecommendations,
  formatBriefingAsMarkdown,
  formatTripDayLabel,
  getTripDayCount,
  sortAdvisoriesBySeverity,
  validateBriefingForm,
} from './briefingParser';
import type { CitedRecommendation, LocalAdvisory } from '../types/briefing';

test('extractGroundingFromSteps deduplicates url_citation and search queries', () => {
  const result = extractGroundingFromSteps([
    {
      type: 'google_search_call',
      arguments: { queries: ['Kyoto December 2026 events', 'Kyoto winter advisories'] },
    },
    {
      type: 'model_output',
      content: [
        {
          type: 'text',
          text: '{"headline":"Kyoto Dispatch"}',
          annotations: [
            { type: 'url_citation', url: 'https://www.kyoto.travel/en', title: 'Kyoto Official Guide' },
            { type: 'url_citation', url: 'https://www.kyoto.travel/en', title: 'Duplicate URL' },
            { type: 'url_citation', url: 'https://www.jma.go.jp/en', title: 'Japan Meteorological Agency' },
          ],
        },
      ],
    },
  ]);

  assert.deepEqual(result.searchQueries, [
    'Kyoto December 2026 events',
    'Kyoto winter advisories',
  ]);
  assert.equal(result.sources.length, 2);
  assert.equal(result.sources[0].domain, 'kyoto.travel');
  assert.equal(result.sources[1].title, 'Japan Meteorological Agency');
});

test('extractJsonObjectFromText parses fenced JSON and raw objects', () => {
  const fenced = 'Here is the report:\n```json\n{"headline": "Vienna Advent", "advisories": []}\n```';
  const parsed = extractJsonObjectFromText(fenced);
  assert.equal(parsed?.headline, 'Vienna Advent');

  const invalid = 'Plain prose without JSON';
  assert.equal(extractJsonObjectFromText(invalid), null);
});

test('sortAdvisoriesBySeverity orders alert before watch before clear', () => {
  const input: LocalAdvisory[] = [
    {
      id: '1',
      title: 'Clear skies',
      category: 'Weather',
      severity: 'clear',
      summary: 'Nominal',
      effectiveWindow: 'Dec 18',
      actionRequired: 'None',
    },
    {
      id: '2',
      title: 'Rail strike',
      category: 'Transit',
      severity: 'alert',
      summary: 'Delays',
      effectiveWindow: 'Dec 19',
      actionRequired: 'Use metro',
    },
    {
      id: '3',
      title: 'Early closure',
      category: 'Museums',
      severity: 'watch',
      summary: 'Closes at 16:00',
      effectiveWindow: 'Dec 24',
      actionRequired: 'Arrive early',
    },
  ];

  const sorted = sortAdvisoriesBySeverity(input);
  assert.deepEqual(
    sorted.map((a) => a.severity),
    ['alert', 'watch', 'clear']
  );
});

test('filterRecommendations matches category and query case-insensitively', () => {
  const recs: CitedRecommendation[] = [
    {
      id: 'r1',
      name: 'Kichi Kichi Ramen',
      category: 'Dining',
      neighborhood: 'Pontocho',
      bestTime: 'Evening',
      summary: 'Warm seasonal broth.',
      practicalNote: 'Counter seats only.',
    },
    {
      id: 'r2',
      name: 'Nanzen-ji Aqueduct',
      category: 'Outdoors',
      neighborhood: 'Higashiyama',
      bestTime: 'Morning',
      summary: 'Quiet brick aqueduct walk.',
      practicalNote: 'Open dawn to dusk.',
    },
  ];

  assert.equal(filterRecommendations(recs, 'Dining', '').length, 1);
  assert.equal(filterRecommendations(recs, 'All', 'higashiyama').length, 1);
  assert.equal(filterRecommendations(recs, 'Culture', '').length, 0);
});

test('validateBriefingForm rejects empty destination and inverted dates', () => {
  assert.equal(
    validateBriefingForm({ destination: '   ', startDate: '2026-12-20', endDate: '2026-12-23' }),
    'Please enter a destination city or region.'
  );
  assert.equal(
    validateBriefingForm({ destination: 'Lisbon', startDate: '2026-12-25', endDate: '2026-12-20' }),
    'Departure date must be on or after the arrival date.'
  );
  assert.equal(
    validateBriefingForm({ destination: 'Lisbon', startDate: '2026-12-20', endDate: '2026-12-23' }),
    null
  );
});

test('getTripDayCount and formatTripDayLabel compute accurate day labels', () => {
  assert.equal(getTripDayCount('2026-12-18', '2026-12-21'), 4);
  assert.match(formatTripDayLabel('2026-12-18', 2), /^Day 2 · Dec 19/);
});

test('buildBriefingFromModelOutput maps structured model payload and exports markdown', () => {
  const briefing = buildBriefingFromModelOutput({
    rawText: JSON.stringify({
      destination: 'Tokyo',
      countryOrRegion: 'Japan',
      headline: 'Tokyo Winter Illuminations',
      executiveSummary: 'Clear winter air and holiday evening markets.',
      advisories: [{ title: 'Shibuya NYE crowds', severity: 'alert', summary: 'Restrictions after 21:00' }],
      seasonalHighlights: [{ title: 'Marunouchi Illumination', dateWindow: 'Dec 18–25', neighborhood: 'Marunouchi' }],
      recommendations: [{ name: 'Nezu Museum', category: 'Culture', neighborhood: 'Minami-Aoyama' }],
    }),
    destination: 'Tokyo',
    startDate: '2026-12-18',
    endDate: '2026-12-21',
    focus: 'Culture & Arts',
    sources: [{ id: 's1', url: 'https://www.gotokyo.org/en/', title: 'Go Tokyo', domain: 'gotokyo.org' }],
    searchQueries: ['Tokyo December events 2026'],
  });

  assert.equal(briefing.advisories[0].severity, 'alert');
  assert.equal(briefing.recommendations[0].category, 'Culture');

  const md = formatBriefingAsMarkdown(briefing, [
    {
      id: 'p1',
      briefingId: briefing.id,
      dayNumber: 1,
      timeSlot: 'Afternoon',
      title: 'Nezu Museum',
      category: 'Culture',
      neighborhood: 'Minami-Aoyama',
      notes: 'Book timed entry',
      confirmed: true,
    },
  ]);
  assert.match(md, /# Tokyo — Travel & Event Briefing/);
  assert.match(md, /\[x\] Day 1 \(Afternoon\) — \*\*Nezu Museum\*\*/);
});
