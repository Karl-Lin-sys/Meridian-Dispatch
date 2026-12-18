import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  buildBriefingFromModelOutput,
  extractGroundingFromSteps,
  validateBriefingForm,
  type InteractionStepLike,
} from './src/utils/briefingParser.ts';
import type { TravelFocus } from './src/types/briefing.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function createAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function classifyGeminiError(err: unknown): { status: number; message: string; code: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('api key not valid')) {
    return {
      status: 400,
      code: 'API_KEY_INVALID',
      message: 'Gemini API key is invalid. Please check your key in Settings > Secrets.',
    };
  }
  if (lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message: 'Gemini API access was denied. Verify the API key permissions in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message:
        'Live search quota was reached. Please wait a moment and retry, or select a billing-enabled key in Settings > Secrets.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      code: 'NOT_FOUND',
      message: 'The requested Gemini model endpoint was not found.',
    };
  }
  return {
    status: 502,
    code: 'UPSTREAM_ERROR',
    message: rawMessage || 'Unable to complete the live search briefing right now.',
  };
}

async function runWithRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const classified = classifyGeminiError(err);
    if (retries > 0 && classified.status === 502) {
      await new Promise((resolve) => setTimeout(resolve, 900));
      return runWithRetry(fn, retries - 1);
    }
    throw err;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, model: MODEL_NAME });
  });

  app.post('/api/briefing', async (req, res) => {
    const destination = typeof req.body?.destination === 'string' ? req.body.destination.trim() : '';
    const startDate = typeof req.body?.startDate === 'string' ? req.body.startDate.trim() : '';
    const endDate = typeof req.body?.endDate === 'string' ? req.body.endDate.trim() : '';
    const focus = (typeof req.body?.focus === 'string' ? req.body.focus.trim() : 'Balanced') as TravelFocus;
    const travelers = Number(req.body?.travelers) > 0 ? Math.min(20, Number(req.body.travelers)) : 2;

    const validationError = validateBriefingForm({ destination, startDate, endDate });
    if (validationError) {
      res.status(400).json({ error: validationError, code: 'VALIDATION_ERROR' });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live Search Grounding requires GEMINI_API_KEY to be configured in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const todayStr = new Date().toISOString().slice(0, 10);

    const systemInstruction = [
      'You are Meridian Dispatch, an editorial travel and event intelligence desk.',
      `Today is ${todayStr}. Use Google Search grounding to check current seasonal events, local advisories (transit, strikes, closures, weather, entry rules), and real venues/activities for the exact destination and travel dates.`,
      'Return ONLY a single valid JSON object (no markdown commentary outside the JSON) matching this structure:',
      '{',
      '  "destination": "City name",',
      '  "countryOrRegion": "Country or Region",',
      '  "coordinatesLabel": "e.g. 35.01° N, 135.77° E",',
      '  "headline": "Concise 6-10 word editorial headline for this travel window",',
      '  "executiveSummary": "2-3 sentences summarizing current seasonal atmosphere, key advisories, and timing nuances.",',
      '  "weather": {',
      '    "temperatureRange": "e.g. 3°C – 11°C (37°F – 52°F)",',
      '    "conditions": "Verified seasonal forecast summary",',
      '    "daylightWindow": "e.g. 07:01 – 16:48",',
      '    "packingNote": "Specific practical clothing/gear advice"',
      '  },',
      '  "advisories": [',
      '    {',
      '      "title": "Short advisory title",',
      '      "category": "Transit | Weather | Closures | Entry | Safety",',
      '      "severity": "alert | watch | clear",',
      '      "summary": "Specific factual detail found via search",',
      '      "effectiveWindow": "Date or hours",',
      '      "actionRequired": "Concrete traveler action",',
      '      "sourceTitle": "Publisher or official body name",',
      '      "sourceUrl": "Exact URL from search results if known"',
      '    }',
      '  ],',
      '  "seasonalHighlights": [',
      '    {',
      '      "title": "Event, exhibition, or seasonal phenomenon name",',
      '      "dateWindow": "Exact dates or seasonal hours",',
      '      "neighborhood": "District or venue area",',
      '      "category": "Festival | Exhibition | Seasonal Nature | Market | Performance",',
      '      "summary": "Why it matters right now during these dates",',
      '      "bookingTip": "Ticketing, timing, or queue guidance",',
      '      "sourceTitle": "Official or media source name",',
      '      "sourceUrl": "Exact URL from search results if known"',
      '    }',
      '  ],',
      '  "recommendations": [',
      '    {',
      '      "name": "Venue, restaurant, walk, or cultural stop name",',
      '      "category": "Dining | Culture | Outdoors | Nightlife | Practical",',
      '      "neighborhood": "District",',
      '      "bestTime": "Optimal time of day",',
      '      "summary": "Specific reason to visit during this season",',
      '      "practicalNote": "Reservation policy, cash/card note, or transit access",',
      '      "sourceTitle": "Source name",',
      '      "sourceUrl": "Exact URL from search results if known"',
      '    }',
      '  ]',
      '}',
      'Include 3-4 advisories, 4-5 seasonalHighlights, and 5-6 recommendations across varied categories.',
    ].join('\n');

    const userPrompt = `Prepare a real-time travel & event briefing for ${destination} from ${startDate} to ${endDate} for ${travelers} traveler(s). Primary focus: ${focus}. Search for live seasonal events, exhibitions, holiday hours or closures, transit disruptions, weather advisories, and notable local venues active during ${startDate} to ${endDate}.`;

    try {
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          input: userPrompt,
          system_instruction: systemInstruction,
          tools: [{ type: 'google_search' }],
          generation_config: { thinking_level: 'low' },
          store: false,
        })
      );

      const steps = (interaction.steps ?? []) as InteractionStepLike[];
      const { sources, searchQueries, combinedOutputText } = extractGroundingFromSteps(steps);
      const rawText = combinedOutputText || interaction.output_text || '';

      const briefing = buildBriefingFromModelOutput({
        rawText,
        destination,
        startDate,
        endDate,
        focus,
        sources,
        searchQueries,
      });

      res.json({ briefing });
    } catch (err) {
      const classified = classifyGeminiError(err);
      res.status(classified.status).json({ error: classified.message, code: classified.code });
    }
  });

  app.post('/api/briefing/follow-up', async (req, res) => {
    const destination = typeof req.body?.destination === 'string' ? req.body.destination.trim() : '';
    const startDate = typeof req.body?.startDate === 'string' ? req.body.startDate.trim() : '';
    const endDate = typeof req.body?.endDate === 'string' ? req.body.endDate.trim() : '';
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';

    if (!destination || !question) {
      res.status(400).json({
        error: 'Both destination and a follow-up question are required.',
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live Search Grounding requires GEMINI_API_KEY to be configured in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const todayStr = new Date().toISOString().slice(0, 10);

    try {
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          input: `Destination: ${destination} (Travel dates: ${startDate || 'upcoming'} to ${endDate || 'upcoming'}). Today is ${todayStr}. Traveler question: ${question}`,
          system_instruction:
            'You are Meridian Dispatch, a concise travel intelligence desk. Use Google Search grounding to answer the specific traveler question with concrete, current facts, dates, hours, or advisories. Keep your response concise (2-4 clear sentences or short bullet points) and grounded in verified search results.',
          tools: [{ type: 'google_search' }],
          generation_config: { thinking_level: 'low' },
          store: false,
        })
      );

      const steps = (interaction.steps ?? []) as InteractionStepLike[];
      const { sources, searchQueries, combinedOutputText } = extractGroundingFromSteps(steps);
      const answer = combinedOutputText || interaction.output_text || 'No grounded answer was returned.';

      res.json({
        question,
        answer,
        sources,
        searchQueries,
        answeredAt: new Date().toISOString(),
      });
    } catch (err) {
      const classified = classifyGeminiError(err);
      res.status(classified.status).json({ error: classified.message, code: classified.code });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian Dispatch server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
