import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  CATEGORIES,
  GEMINI_API_KEY,
  GEMINI_MODEL,
  SLA_HOURS_BY_SEVERITY,
  TEAM_LABELS,
} from '../config.js';

const hasGemini = Boolean(GEMINI_API_KEY);
const genAI = hasGemini ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;

// Vision models are versioned per API generation. Try the configured model first,
// then fall back through known-good multimodal models so photo analysis keeps working
// even if a model name is retired by Google.
const MODEL_CANDIDATES = [
  ...new Set([
    GEMINI_MODEL,
    'gemini-3.5-flash-lite',
    'gemini-3.5-flash',
    'gemini-3.1-flash-lite',
    'gemini-2.5-flash',
  ]),
].filter(Boolean);
let preferredModel = null;

export function getAiMode() {
  return hasGemini
    ? `Gemini Multimodal API (Live · ${preferredModel || GEMINI_MODEL})`
    : 'ScanFix AI Heuristic Engine (Demo Mode)';
}

const KEYWORD_RULES = [
  {
    category: 'IT',
    keywords: [
      'projector', 'wifi', 'wi-fi', 'router', 'internet', 'network', 'computer', 'pc',
      'monitor', 'keyboard', 'mouse', 'hdmi', 'cable', 'lan', 'screen', 'smartboard',
      'printer', 'software', 'system', 'bluetooth', 'speaker', 'mic', 'audio', 'server',
      'no signal', 'blank screen', 'slow net', 'disconnected', 'display',
    ],
  },
  {
    category: 'Electrical',
    keywords: [
      'light', 'tube', 'bulb', 'led', 'fan', 'ac', 'air conditioner', 'socket', 'plug',
      'switch', 'wire', 'spark', 'shock', 'power', 'blackout', 'mcb', 'fuse', 'voltage',
      'short circuit', 'burning smell', 'flicker', 'cooling', 'no power', 'regulator',
      'electric', 'outage',
    ],
  },
  {
    category: 'Plumbing',
    keywords: [
      'leak', 'leaking', 'water', 'pipe', 'tap', 'faucet', 'drain', 'clog', 'blocked',
      'flush', 'toilet', 'sink', 'basin', 'overflow', 'dripping', 'seepage', 'wet floor',
      'geyser', 'cooler', 'drinking water', 'no water', 'flood', 'plumbing',
    ],
  },
  {
    category: 'Housekeeping',
    keywords: [
      'dirty', 'dust', 'trash', 'garbage', 'smell', 'odor', 'foul', 'stain', 'spill',
      'washroom', 'clean', 'cleaning', 'sweep', 'mop', 'sanit', 'hygiene', 'soap',
      'tissue', 'pest', 'insect', 'mosquito', 'cobweb', 'mess', 'litter', 'waste',
    ],
  },
  {
    category: 'Furniture',
    keywords: [
      'chair', 'desk', 'table', 'bench', 'door', 'hinge', 'lock', 'window', 'glass',
      'cupboard', 'shelf', 'board', 'whiteboard', 'blackboard', 'broken leg', 'wobble',
      'drawer', 'handle', 'curtain', 'blinds', 'podium', 'seat', 'wooden', 'furniture',
      'crack', 'broken frame',
    ],
  },
];

const SPAM_PATTERNS = [
  /^(hi|hello|hey|test|testing|ok|okay|lol|haha|asdf|qwerty|abc|123+|na|none|\.+)$/i,
  /(buy now|free money|crypto|bitcoin|promo code|click here|win prize|loan offer|casino|discount offer)/i,
  /^(.)\1{4,}$/i,
];

const CRITICAL_KEYWORDS = [
  'spark', 'short circuit', 'shock', 'burning', 'fire', 'smoke', 'flood', 'overflow',
  'burst', 'live wire', 'emergency', 'danger', 'hazard', 'gas', 'collapse', 'shattered glass',
  'no power', 'blackout', 'server down',
];

const HIGH_KEYWORDS = [
  'not working', 'broken', 'dead', 'leak', 'leaking', 'urgent', 'exam', 'lecture',
  'stopped', 'down', 'jammed', 'blocked', 'clogged', 'no signal', 'blank', 'ac',
  'projector', 'wifi', 'wi-fi', 'router', 'water', 'stuck', 'damaged', 'smell',
];

const LOW_KEYWORDS = [
  'minor', 'slightly', 'small', 'squeak', 'loose', 'scratch', 'cosmetic', 'faded',
  'dust', 'dim', 'suggestion', 'request', 'tidy', 'replacement soon',
];

function detectSpam(note) {
  const cleaned = (note || '').trim();
  if (cleaned.length < 4) {
    return { isSpam: true, reason: 'Report note is too short to describe a maintenance issue.' };
  }
  const lettersOnly = cleaned.replace(/[^a-zA-Z]/g, '');
  if (lettersOnly.length < 3) {
    return { isSpam: true, reason: 'Report contains insufficient meaningful text.' };
  }
  for (const pattern of SPAM_PATTERNS) {
    if (pattern.test(cleaned)) {
      return { isSpam: true, reason: 'Detected as non-actionable test or promotional spam.' };
    }
  }
  // Gibberish check: high ratio of repeated consecutive consonants
  if (/[bcdfghjklmnpqrstvwxyz]{7,}/i.test(cleaned)) {
    return { isSpam: true, reason: 'Text appears to be random keyboard mashing or gibberish.' };
  }
  return { isSpam: false, reason: null };
}

function heuristicTriage({ note, room, file }) {
  const spamCheck = detectSpam(note);
  const text = `${note || ''} ${file?.originalname || ''}`.toLowerCase();

  let bestCategory = 'Housekeeping';
  let bestScore = 0;
  let matchedTerms = [];

  for (const rule of KEYWORD_RULES) {
    const hits = rule.keywords.filter((kw) => text.includes(kw));
    if (hits.length > bestScore) {
      bestScore = hits.length;
      bestCategory = rule.category;
      matchedTerms = hits;
    }
  }

  // Fallback category hints from room type
  if (bestScore === 0 && room) {
    const roomType = (room.roomType || '').toLowerCase();
    if (roomType.includes('computer') || roomType.includes('server')) bestCategory = 'IT';
    else if (roomType.includes('washroom')) bestCategory = 'Plumbing';
    else if (roomType.includes('lab')) bestCategory = 'Electrical';
    else bestCategory = 'Furniture';
  }

  let severity = 'Medium';
  if (CRITICAL_KEYWORDS.some((kw) => text.includes(kw))) {
    severity = 'Critical';
  } else if (HIGH_KEYWORDS.some((kw) => text.includes(kw))) {
    severity = 'High';
  } else if (LOW_KEYWORDS.some((kw) => text.includes(kw))) {
    severity = 'Low';
  }

  const confidence = spamCheck.isSpam
    ? 0.94
    : Math.min(0.97, 0.72 + bestScore * 0.08 + (file ? 0.06 : 0));

  const detectedAssets = (room?.assets || []).filter((asset) => {
    const tokens = asset.toLowerCase().split(/\s+/);
    return tokens.some((t) => t.length > 2 && text.includes(t));
  });

  const summary = spamCheck.isSpam
    ? 'Flagged by spam filter — ticket blocked from dispatch queue.'
    : `${severity} ${bestCategory} issue detected in ${room?.roomName || 'campus room'}${
        detectedAssets.length ? ` (${detectedAssets.join(', ')})` : ''
      }. Auto-routed to ${TEAM_LABELS[bestCategory]}.`;

  return {
    provider: 'ScanFix AI Heuristic Engine',
    isSpam: spamCheck.isSpam,
    spamReason: spamCheck.reason,
    category: bestCategory,
    severity,
    slaHours: SLA_HOURS_BY_SEVERITY[severity],
    confidence: Number(confidence.toFixed(2)),
    summary,
    detectedAssets,
    matchedKeywords: matchedTerms.slice(0, 5),
    recommendedAction: spamCheck.isSpam
      ? 'No dispatch required.'
      : `Dispatch ${TEAM_LABELS[bestCategory]} technician with ${SLA_HOURS_BY_SEVERITY[severity]}h SLA target.`,
    visionAnalyzed: Boolean(file),
    analyzedAt: new Date().toISOString(),
  };
}

export async function runAiTriage({ note, room, file }) {
  // Always guard obvious spam locally first to save API latency
  const quickSpam = detectSpam(note);
  if (quickSpam.isSpam) {
    return heuristicTriage({ note, room, file });
  }

  if (!hasGemini || !genAI) {
    return heuristicTriage({ note, room, file });
  }

  try {
    const hasPhoto = Boolean(file?.buffer && file.mimetype?.startsWith('image/'));
    const prompt = [
      'You are ScanFix, a campus maintenance VISION AI. You classify a reported problem so it can be routed to the correct repair team.',
      hasPhoto
        ? 'A photo of the problem is attached. Examine the IMAGE first: identify the main object/fixture and the visible defect, and choose the category from what the photo actually shows. Use the text note only to refine or disambiguate.'
        : 'No photo was attached, so classify from the written note.',
      '',
      'Choose EXACTLY ONE category from this list:',
      '- "IT": computers, laptops, monitors, projectors, smartboards, keyboards, mice, printers, routers, Wi-Fi access points, network/LAN cables, speakers, microphones, servers, software/digital faults.',
      '- "Electrical": ceiling/wall/tube lights, LED bulbs, fans, air conditioners (AC), sockets, plugs, switches, wiring, power points, MCBs/fuses, sparking, short circuits, power outages.',
      '- "Plumbing": leaking taps/pipes, blocked or overflowing drains, toilets, wash basins, taps, water coolers, geysers, seepage, running or standing water.',
      '- "Housekeeping": dirt, dust, garbage/trash, stains, spills, bad odour, litter, dirty washrooms, pests/insects, cobwebs, uncleaned areas.',
      '- "Furniture": chairs, desks, tables, benches, doors, windows, locks, hinges, cupboards, shelves, whiteboards/blackboards, podiums, broken or wobbly wood/metal fixtures.',
      '',
      'Severity guide: "Critical" = fire/shock/spark/flood/live wire/structural collapse that is immediately hazardous; "High" = not working, leaking, or blocking normal use; "Medium" = partially faulty or inconvenient; "Low" = minor or cosmetic.',
      '',
      `Room Context: Block ${room?.block}, Floor ${room?.floor}, ${room?.roomName} (${room?.roomNumber}).`,
      `Known Room Assets: ${(room?.assets || []).join(', ') || 'General fixtures'}.`,
      `Student Note: "${note}"`,
      '',
      'Respond strictly with valid JSON only, NO markdown fences, NO extra text:',
      '{',
      '  "isSpam": boolean, // true only if the report is meaningless spam/advertising, not a real maintenance issue',
      '  "spamReason": string | null,',
      '  "imageDescription": string, // one sentence describing what is actually visible in the photo (use "" if no photo)',
      '  "detectedObjects": string[], // concrete objects/fixtures seen in the photo, e.g. ["broken wooden chair"]',
      '  "category": "IT" | "Electrical" | "Housekeeping" | "Plumbing" | "Furniture",',
      '  "severity": "Low" | "Medium" | "High" | "Critical",',
      '  "confidence": number (0.0 to 1.0),',
      '  "summary": string, // one concise sentence stating the issue and why it was categorized this way',
      '  "detectedAssets": string[], // known room assets involved, if any',
      '  "recommendedAction": string',
      '}',
    ].join('\n');

    const parts = [{ text: prompt }];
    if (hasPhoto) {
      parts.push({
        inlineData: {
          mimeType: file.mimetype,
          data: file.buffer.toString('base64'),
        },
      });
    }

    const order = preferredModel
      ? [preferredModel, ...MODEL_CANDIDATES.filter((m) => m !== preferredModel)]
      : MODEL_CANDIDATES;

    let rawText = null;
    let usedModel = null;
    let lastErr = null;
    for (const modelName of order) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(parts);
        rawText = result.response.text().trim();
        usedModel = modelName;
        preferredModel = modelName;
        break;
      } catch (err) {
        lastErr = err;
      }
    }
    if (!rawText) throw lastErr || new Error('No Gemini vision model responded');

    const cleanedJson = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleanedJson);

    const category = CATEGORIES.includes(parsed.category) ? parsed.category : 'Housekeeping';
    const severity = SLA_HOURS_BY_SEVERITY[parsed.severity] ? parsed.severity : 'Medium';
    const detectedObjects = Array.isArray(parsed.detectedObjects) ? parsed.detectedObjects : [];
    const detectedAssets =
      Array.isArray(parsed.detectedAssets) && parsed.detectedAssets.length
        ? parsed.detectedAssets
        : detectedObjects;

    return {
      provider: `Gemini Multimodal API (${usedModel})`,
      isSpam: Boolean(parsed.isSpam),
      spamReason: parsed.spamReason || null,
      category,
      severity,
      slaHours: SLA_HOURS_BY_SEVERITY[severity],
      confidence: Number(parsed.confidence || 0.88),
      summary:
        parsed.summary ||
        `${severity} ${category} issue detected in ${room?.roomName || 'room'}.`,
      imageDescription: String(parsed.imageDescription || '').trim(),
      detectedObjects,
      detectedAssets,
      matchedKeywords: [],
      recommendedAction:
        parsed.recommendedAction ||
        `Dispatch ${TEAM_LABELS[category]} team within ${SLA_HOURS_BY_SEVERITY[severity]}h.`,
      visionAnalyzed: hasPhoto,
      analyzedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn('[aiTriage] Gemini call failed, using local fallback:', err.message);
    return {
      ...heuristicTriage({ note, room, file }),
      fallbackReason: 'Gemini API unavailable — used local heuristic engine',
    };
  }
}

function tokenize(text) {
  const stopWords = new Set([
    'the', 'is', 'in', 'at', 'of', 'a', 'an', 'and', 'or', 'to', 'for', 'not',
    'this', 'that', 'it', 'on', 'with', 'from', 'very', 'please', 'room', 'has',
    'have', 'been', 'are', 'was', 'were', 'very', 'fix', 'issue', 'problem',
  ]);
  return new Set(
    (text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !stopWords.has(w))
  );
}

export function findDuplicateTicket({ existingTickets, roomId, category, note, detectedAssets }) {
  const candidates = existingTickets.filter(
    (t) => t.roomId === roomId && t.status !== 'Resolved'
  );
  if (candidates.length === 0) return null;

  const incomingTokens = tokenize(`${note} ${(detectedAssets || []).join(' ')}`);

  let bestMatch = null;
  let bestSimilarity = 0;

  for (const ticket of candidates) {
    const sameCategory = ticket.category === category;
    const candidateTokens = tokenize(
      `${ticket.note} ${(ticket.aiTriage?.detectedAssets || []).join(' ')}`
    );

    let overlap = 0;
    for (const token of incomingTokens) {
      if (candidateTokens.has(token)) overlap += 1;
    }

    const unionSize = Math.max(1, new Set([...incomingTokens, ...candidateTokens]).size);
    const jaccard = overlap / unionSize;

    // Duplicate rule: same room + same category strongly signals a shared asset fault
    const score = (sameCategory ? 0.58 : 0.15) + jaccard * 0.6;
    if (score >= 0.58 && score > bestSimilarity) {
      bestSimilarity = score;
      bestMatch = ticket;
    }
  }

  if (!bestMatch) return null;

  return {
    ticket: bestMatch,
    similarity: Number(Math.min(0.99, bestSimilarity).toFixed(2)),
    reason:
      bestMatch.category === category
        ? `Same room (${bestMatch.roomName}) & active ${category} issue already in progress.`
        : `High text/asset overlap with active ticket ${bestMatch.ticketCode} in ${bestMatch.roomName}.`,
  };
}
