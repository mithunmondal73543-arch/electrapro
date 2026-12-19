import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { DashboardOverviewResponse } from '../types/index.ts';
import { PRICING_PLANS } from '../config/pricingConfig.ts';
import { getLanguageMetadata } from '../i18n/languages.ts';

function isFirebaseProvisioned(): boolean {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return false;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8')) as {
      projectId?: string;
      firestoreDatabaseId?: string;
    };
    return Boolean(raw.projectId && raw.firestoreDatabaseId);
  } catch {
    return false;
  }
}

interface GenerateAiReportBody {
  languageCode?: string;
  assetCode?: string;
  equipmentName?: string;
  specifications?: string;
  measurements?: string;
  observations?: string;
}

interface HomeAssistantChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
  hasImage?: boolean;
}

interface HomeAssistantChatBody {
  languageCode?: string;
  messages?: HomeAssistantChatMessageInput[];
  image?: {
    mimeType?: string;
    data?: string;
  };
}

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function createApiRouter() {
  const router = express.Router();

  router.get('/pricing/plans', (_req: Request, res: Response) => {
    res.json({
      paymentProcessingActive: false,
      serverEnforcementReady: true,
      plans: PRICING_PLANS.map((plan) => ({
        id: plan.id,
        name: plan.name,
        limits: plan.limits,
        prices: plan.prices,
      })),
    });
  });

  router.get('/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'electrapro-api',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      geminiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
      databaseConnected: isFirebaseProvisioned(),
    });
  });

  router.get('/location/geocode', async (req: Request, res: Response) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (rawQuery.length < 2 || rawQuery.length > 140) {
      res.status(400).json({
        error: 'Please enter a valid city, area name, PIN/postal code, or coordinates.',
      });
      return;
    }

    const coordMatch = rawQuery.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if (coordMatch) {
      const lat = Number(coordMatch[1]);
      const lng = Number(coordMatch[2]);
      if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        res.json({
          latitude: lat,
          longitude: lng,
          label: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          source: 'coordinates',
        });
        return;
      }
      res.status(400).json({
        error: 'Coordinates must have latitude between -90 and 90 and longitude between -180 and 180.',
      });
      return;
    }

    try {
      const fetchNominatim = async (params: URLSearchParams) => {
        const url = `https://nominatim.openstreetmap.org/search?${params.toString()}`;
        const response = await fetch(url, {
          headers: {
            'User-Agent': 'ElectraPro-HomeAssistant/1.0',
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(6500),
        });
        if (!response.ok) {
          throw new Error(`Geocoder returned HTTP ${response.status}`);
        }
        return (await response.json()) as Array<{
          lat?: string;
          lon?: string;
          display_name?: string;
        }>;
      };

      let results: Array<{ lat?: string; lon?: string; display_name?: string }> = [];
      if (/^\d{6}$/.test(rawQuery)) {
        const pinParams = new URLSearchParams({
          postalcode: rawQuery,
          countrycodes: 'in',
          format: 'jsonv2',
          limit: '3',
        });
        results = await fetchNominatim(pinParams);
      }

      if (results.length === 0) {
        const genericParams = new URLSearchParams({
          q: rawQuery,
          format: 'jsonv2',
          limit: '3',
        });
        results = await fetchNominatim(genericParams);
      }

      const first = results[0];
      if (!first || !first.lat || !first.lon) {
        res.status(404).json({
          error:
            'No matching location or PIN code was found. Try including your city name or enter latitude, longitude coordinates.',
        });
        return;
      }

      const latitude = Number(first.lat);
      const longitude = Number(first.lon);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        res.status(502).json({ error: 'Geocoder returned invalid coordinates.' });
        return;
      }

      res.json({
        latitude,
        longitude,
        label: first.display_name || rawQuery,
        source: 'nominatim',
      });
    } catch {
      res.status(503).json({
        error:
          'Automatic location lookup is temporarily unavailable. You can enter coordinates directly (for example: 22.5726, 88.3639).',
      });
    }
  });

  router.post('/ai-reports/generate', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Configure it in Settings > Secrets to enable AI report generation.',
      });
      return;
    }

    const body = (req.body || {}) as GenerateAiReportBody;
    const assetCode = typeof body.assetCode === 'string' ? body.assetCode.trim() : '';
    const equipmentName = typeof body.equipmentName === 'string' ? body.equipmentName.trim() : '';
    const specifications = typeof body.specifications === 'string' ? body.specifications.trim() : '';
    const measurements = typeof body.measurements === 'string' ? body.measurements.trim() : '';
    const observations = typeof body.observations === 'string' ? body.observations.trim() : '';
    const langMeta = getLanguageMetadata(body.languageCode || 'en');

    if (!assetCode || !equipmentName || !observations) {
      res.status(400).json({
        error: 'Equipment ID, equipment name, and technician observations are required.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = [
        'You are a senior electrical reliability engineer drafting a formal maintenance report.',
        `Write the report strictly in ${langMeta.englishName} (${langMeta.nativeName}, language code "${langMeta.code}").`,
        'CRITICAL RULES:',
        '1. Preserve equipment IDs, serial/model numbers, and standard technical units/abbreviations (kV, kVA, A, V, Hz, °C, °F, NFPA 70B, NEC) verbatim without translating or altering them.',
        '2. NEVER invent, estimate, or fabricate any electrical measurements, temperatures, voltages, currents, or test values that are not explicitly provided in the input.',
        '3. If measurements are sparse or missing, explicitly state that only the technician-recorded measurements are included and further field testing is required.',
        '4. Keep technical meaning precise and professional.',
      ].join('\n');

      const userPrompt = [
        `Target Language: ${langMeta.englishName} (${langMeta.nativeName})`,
        `Asset ID (keep verbatim): ${assetCode}`,
        `Equipment Name & Model (keep model numbers verbatim): ${equipmentName}`,
        `Nameplate Specifications: ${specifications || 'Not provided'}`,
        `Measured Field Readings: ${measurements || 'Not recorded'}`,
        `Technician Field Observations: ${observations}`,
      ].join('\n');

      const callGenerate = () =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reportTitle: {
                  type: Type.STRING,
                  description: 'Concise maintenance report title including the verbatim Asset ID.',
                },
                executiveSummary: {
                  type: Type.STRING,
                  description: 'Clear 2-3 sentence diagnostic overview in the requested language.',
                },
                technicalFindings: {
                  type: Type.STRING,
                  description:
                    'Structured summary of recorded observations and verbatim measured values without inventing new numbers.',
                },
                recommendations: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Actionable corrective and preventive maintenance steps.',
                },
              },
              required: ['reportTitle', 'executiveSummary', 'technicalFindings', 'recommendations'],
            },
          },
        });

      let response;
      try {
        response = await callGenerate();
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message : '';
        if (msg.includes('503') || msg.includes('UNAVAILABLE')) {
          await new Promise((r) => setTimeout(r, 1200));
          response = await callGenerate();
        } else {
          throw firstErr;
        }
      }

      const rawText = (response.text || '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        reportTitle?: string;
        executiveSummary?: string;
        technicalFindings?: string;
        recommendations?: string[];
      };

      res.json({
        languageCode: langMeta.code,
        languageNativeName: langMeta.nativeName,
        dir: langMeta.dir,
        assetCode,
        equipmentName,
        specifications,
        measurements,
        reportTitle: parsed.reportTitle || `${assetCode} Maintenance Report`,
        executiveSummary: parsed.executiveSummary || '',
        technicalFindings: parsed.technicalFindings || '',
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
        generatedAt: new Date().toISOString(),
        modelUsed: 'gemini-4-hydrogen',
      });
    } catch (err) {
      const rawMessage =
        err instanceof Error ? err.message : 'Unexpected server error while generating report.';
      let statusCode = 500;
      let cleanMessage = rawMessage;
      try {
        const parsedErr = JSON.parse(rawMessage) as {
          error?: { code?: number; message?: string; status?: string };
        };
        if (parsedErr?.error?.code === 503 || parsedErr?.error?.status === 'UNAVAILABLE') {
          statusCode = 503;
        }
        if (parsedErr?.error?.message) {
          cleanMessage = parsedErr.error.message;
        }
      } catch {
        if (rawMessage.includes('503') || rawMessage.includes('UNAVAILABLE')) {
          statusCode = 503;
        }
      }
      res.status(statusCode).json({ error: cleanMessage });
    }
  });

  router.post('/home-assistant/chat', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Configure it in Settings > Secrets to enable the Home Electrical Assistant.',
      });
      return;
    }

    const body = (req.body || {}) as HomeAssistantChatBody;
    const langMeta = getLanguageMetadata(body.languageCode || 'en');
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const cleanedMessages = rawMessages
      .filter(
        (m): m is HomeAssistantChatMessageInput =>
          Boolean(m) &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string'
      )
      .map((m) => ({
        role: m.role,
        text: m.text.trim(),
        hasImage: Boolean(m.hasImage),
      }))
      .filter((m) => m.text.length > 0 || m.hasImage)
      .slice(-16);

    let validatedImage: { mimeType: string; data: string } | null = null;
    if (body.image && (body.image.data || body.image.mimeType)) {
      const mimeType = typeof body.image.mimeType === 'string' ? body.image.mimeType.trim().toLowerCase() : '';
      const rawData = typeof body.image.data === 'string' ? body.image.data.trim() : '';
      const cleanBase64 = rawData.replace(/^data:[^;]+;base64,/, '');

      if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          error: 'Unsupported image format. Please upload a JPG, JPEG, PNG, or WEBP photo.',
        });
        return;
      }
      if (!cleanBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
        res.status(400).json({
          error: 'Invalid image data received. Please select the photo again.',
        });
        return;
      }
      const byteLength = Buffer.from(cleanBase64, 'base64').byteLength;
      if (byteLength === 0 || byteLength > MAX_IMAGE_BYTES) {
        res.status(400).json({
          error: 'Image size must be 5 MB or smaller.',
        });
        return;
      }
      validatedImage = { mimeType, data: cleanBase64 };
    }

    if (cleanedMessages.length === 0 && !validatedImage) {
      res.status(400).json({
        error: 'Please enter a message or attach a photo before sending.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = [
        'You are the ElectraPro Home Electrical Assistant: warm, friendly, calm, and deeply safety-conscious.',
        `Write every field strictly in ${langMeta.englishName} (${langMeta.nativeName}, language code "${langMeta.code}").`,
        '',
        'COMMUNICATION STYLE:',
        '- Speak in plain, everyday language easy for ordinary homeowners with zero engineering background.',
        '- Only provide deeper technical explanations if the user explicitly asks for technical details.',
        '- Ask at most ONE clear clarifying question at a time when needed.',
        '- Keep replies concise, reassuring, and easy to follow (around 2–5 short sentences or a few clear bullet points).',
        '',
        'MANDATORY ELECTRICAL SAFETY RULES:',
        '1. NEVER tell homeowners to open electrical panels/distribution boards, touch exposed or live wires, bypass circuit breakers/MCBs/RCDs, test live terminals with bare tools, or attempt DIY wiring repairs.',
        '2. EMERGENCY DETECTION: Immediately check for active danger signs in text or photo: smoke, sparks, fire/flames, electric shock, burning/melting plastic smell, or water/moisture near live electrical equipment.',
        '3. If ANY emergency warning sign is present:',
        '   - Set "isEmergency" to true and "recommendElectrician" to true.',
        '   - STOP normal troubleshooting immediately.',
        '   - Instruct the user clearly to keep everyone away, NOT touch wet or damaged switches/panels, switch off the main breaker ONLY if it can be reached completely safely and is dry/undamaged, evacuate if there is fire or heavy smoke, and contact emergency services and a licensed electrician immediately.',
        '',
        'PHOTO ANALYSIS RULES (when an image is attached):',
        '- Describe ONLY what is visibly observable in the photograph (e.g., scorch/burn marks, melted plastic, tripped switch position, loose faceplate, visible water stains, damaged cord jacket).',
        '- Explicitly explain the limitations of judging electrical safety from a photograph alone.',
        '- NEVER claim or imply that hidden wiring behind walls, inside outlets, or inside panels is safe based only on an exterior photo.',
        '- Ask one helpful follow-up question if useful (unless it is an emergency).',
      ].join('\n');

      const geminiContents = cleanedMessages.map((msg, idx) => {
        const isLastUserMsg = idx === cleanedMessages.length - 1 && msg.role === 'user';
        const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
        if (isLastUserMsg && validatedImage) {
          parts.push({
            inlineData: {
              mimeType: validatedImage.mimeType,
              data: validatedImage.data,
            },
          });
        }
        parts.push({
          text: msg.text || 'Please inspect this electrical photo and advise safely.',
        });
        return {
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts,
        };
      });

      if (validatedImage && (geminiContents.length === 0 || geminiContents[geminiContents.length - 1].role !== 'user')) {
        geminiContents.push({
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: validatedImage.mimeType,
                data: validatedImage.data,
              },
            },
            { text: 'Please inspect this electrical photo safely and explain what is visible.' },
          ],
        });
      }

      const callChat = () =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: geminiContents,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: {
                  type: Type.STRING,
                  description:
                    'Complete conversational reply in the requested language (friendly, clear, includes emergency action or single clarifying question when appropriate).',
                },
                isEmergency: {
                  type: Type.BOOLEAN,
                  description:
                    'True ONLY when active emergency warning signs exist (smoke, sparks, fire, electric shock, burning smell, or water near electrical equipment).',
                },
                safetyWarning: {
                  type: Type.STRING,
                  description:
                    'Short highlighted safety reminder (or empty string if no extra callout is needed).',
                },
                recommendElectrician: {
                  type: Type.BOOLEAN,
                  description:
                    'True if a qualified licensed electrician should inspect or resolve this issue.',
                },
              },
              required: ['reply', 'isEmergency', 'safetyWarning', 'recommendElectrician'],
            },
          },
        });

      let response;
      try {
        response = await callChat();
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message : '';
        if (msg.includes('503') || msg.includes('UNAVAILABLE')) {
          await new Promise((r) => setTimeout(r, 1200));
          response = await callChat();
        } else {
          throw firstErr;
        }
      }

      const rawText = (response.text || '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        reply?: string;
        isEmergency?: boolean;
        safetyWarning?: string;
        recommendElectrician?: boolean;
      };

      res.json({
        reply: parsed.reply || rawText,
        isEmergency: Boolean(parsed.isEmergency),
        safetyWarning: typeof parsed.safetyWarning === 'string' ? parsed.safetyWarning : '',
        recommendElectrician: Boolean(parsed.recommendElectrician),
        languageCode: langMeta.code,
        modelUsed: 'gemini-4-hydrogen',
        respondedAt: new Date().toISOString(),
      });
    } catch (err) {
      const rawMessage =
        err instanceof Error ? err.message : 'Unexpected server error while contacting assistant.';
      let statusCode = 500;
      let cleanMessage = rawMessage;
      try {
        const parsedErr = JSON.parse(rawMessage) as {
          error?: { code?: number; message?: string; status?: string };
        };
        if (parsedErr?.error?.code === 503 || parsedErr?.error?.status === 'UNAVAILABLE') {
          statusCode = 503;
        } else if (parsedErr?.error?.code === 429 || parsedErr?.error?.status === 'RESOURCE_EXHAUSTED') {
          statusCode = 429;
        } else if (parsedErr?.error?.code === 403 || parsedErr?.error?.code === 400) {
          statusCode = parsedErr.error.code;
        }
        if (parsedErr?.error?.message) {
          cleanMessage = parsedErr.error.message;
        }
      } catch {
        if (rawMessage.includes('503') || rawMessage.includes('UNAVAILABLE')) {
          statusCode = 503;
        }
      }
      res.status(statusCode).json({ error: cleanMessage });
    }
  });

  router.get('/dashboard/overview', (req: Request, res: Response) => {
    const mode = req.query.mode === 'sample' ? 'sample' : 'live';

    if (mode === 'sample') {
      const samplePayload: DashboardOverviewResponse = {
        dataSource: 'sample_preview',
        databaseConnected: false,
        lastCheckedAt: new Date().toISOString(),
        kpis: {
          totalEquipment: 148,
          pendingMaintenance: 12,
          completedMaintenance: 94,
          generatedReports: 38,
        },
        equipmentStatus: [
          { status: 'operational', label: 'Operational', count: 124, percentage: 83.8 },
          { status: 'maintenance_due', label: 'Maintenance Due', count: 12, percentage: 8.1 },
          {
            status: 'inspection_scheduled',
            label: 'Inspection Scheduled',
            count: 9,
            percentage: 6.1,
          },
          { status: 'offline', label: 'Offline / Lockout', count: 3, percentage: 2.0 },
        ],
        recentActivities: [
          {
            id: 'act-01',
            assetCode: 'SWG-M4-01',
            assetName: 'Main 13.8kV Switchgear Bay A',
            action: 'Infrared thermography scan scheduled',
            assignee: 'Facility Ops Team',
            timestamp: '2026-12-13T06:45:00.000Z',
            category: 'inspection',
          },
          {
            id: 'act-02',
            assetCode: 'TRF-02',
            assetName: 'Dry-Type Step-Down Transformer 1500kVA',
            action: 'Winding resistance baseline logged',
            assignee: 'High-Voltage Lead',
            timestamp: '2026-12-13T04:20:00.000Z',
            category: 'calibration',
          },
          {
            id: 'act-03',
            assetCode: 'MCC-B2',
            assetName: 'Packaging Line Motor Control Center',
            action: 'Contactor coil replacement completed',
            assignee: 'Field Technician',
            timestamp: '2026-12-12T17:10:00.000Z',
            category: 'repair',
          },
          {
            id: 'act-04',
            assetCode: 'UPS-01',
            assetName: 'Control Room 120kVA UPS Bank',
            action: 'Preventive maintenance report drafted',
            assignee: 'Reliability Engineer',
            timestamp: '2026-12-12T14:05:00.000Z',
            category: 'report',
          },
        ],
        monthlyAnalytics: [
          { month: 'Jul', completed: 14, pending: 4, reportsGenerated: 5 },
          { month: 'Aug', completed: 16, pending: 3, reportsGenerated: 6 },
          { month: 'Sep', completed: 12, pending: 5, reportsGenerated: 5 },
          { month: 'Oct', completed: 19, pending: 2, reportsGenerated: 8 },
          { month: 'Nov', completed: 17, pending: 4, reportsGenerated: 7 },
          { month: 'Dec', completed: 16, pending: 3, reportsGenerated: 7 },
        ],
      };
      res.json(samplePayload);
      return;
    }

    const emptyLivePayload: DashboardOverviewResponse = {
      dataSource: 'awaiting_firestore',
      databaseConnected: false,
      lastCheckedAt: new Date().toISOString(),
      kpis: {
        totalEquipment: null,
        pendingMaintenance: null,
        completedMaintenance: null,
        generatedReports: null,
      },
      equipmentStatus: [],
      recentActivities: [],
      monthlyAnalytics: [],
    };
    res.json(emptyLivePayload);
  });

  return router;
}
