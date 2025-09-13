const express = require("express");
const path = require("path");
const { promises: fs } = require("fs");
const sse = require("../realtime/sse");

const router = express.Router();
const { analyzeSentiment, detectSignals, generateHeuristicSuggestions } = require("../ai/reflex");

const DATA_DIR = path.join(__dirname, "..", "data");
const SESSIONS_FILE = path.join(DATA_DIR, "mer_sessions.json");

async function ensureFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(SESSIONS_FILE);
  } catch {
    await fs.writeFile(SESSIONS_FILE, JSON.stringify([]));
  }
}

async function readSessions() {
  await ensureFile();
  const raw = await fs.readFile(SESSIONS_FILE, "utf8");
  return JSON.parse(raw || "[]");
}

async function writeSessions(items) {
  await fs.writeFile(SESSIONS_FILE, JSON.stringify(items, null, 2));
}

// Create session (customer init)
router.post("/", async (req, res) => {
  try {
    const { customerId, policyNumber } = req.body || {};
    if (!customerId || !policyNumber) return res.status(400).send({ message: "customerId, policyNumber required" });
    const items = await readSessions();
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const session = {
      _id: id,
      customerId,
      policyNumber,
      status: "pending", // pending | active | completed | cancelled
      createdAt: new Date().toISOString(),
      acceptedBy: null,
      events: [],
      joined: { customer: false, doctor: false },
      transcript: [],
      partials: {}
    };
    items.push(session);
    await writeSessions(items);
    return res.status(201).send(session);
  } catch (e) {
    return res.status(500).send({ message: "internal error" });
  }
});

// List sessions (optionally by status)
router.get("/", async (req, res) => {
  try {
    const { status } = req.query;
    const items = await readSessions();
    const filtered = status ? items.filter(s => s.status === status) : items;
    return res.status(200).send(filtered.sort((a,b)=> (a.createdAt < b.createdAt ? 1 : -1)));
  } catch (e) {
    return res.status(500).send({ message: "internal error" });
  }
});

// Get one
router.get("/:id", async (req, res) => {
  try {
    const items = await readSessions();
    const one = items.find(s => s._id === req.params.id);
    if (!one) return res.status(404).send({ message: "not found" });
    return res.status(200).send(one);
  } catch (e) {
    return res.status(500).send({ message: "internal error" });
  }
});

// Doctor accepts session
router.post("/:id/accept", async (req, res) => {
  try {
    const { doctorId } = req.body || {};
    if (!doctorId) return res.status(400).send({ message: "doctorId required" });
    const items = await readSessions();
    const idx = items.findIndex(s => s._id === req.params.id);
    if (idx === -1) return res.status(404).send({ message: "not found" });
    items[idx].status = "active";
    items[idx].acceptedBy = doctorId;
    items[idx].acceptedAt = new Date().toISOString();
    await writeSessions(items);
    return res.status(200).send(items[idx]);
  } catch (e) {
    return res.status(500).send({ message: "internal error" });
  }
});

// Complete session
router.post("/:id/complete", async (req, res) => {
  try {
    const items = await readSessions();
    const idx = items.findIndex(s => s._id === req.params.id);
    if (idx === -1) return res.status(404).send({ message: "not found" });
    items[idx].status = "completed";
    items[idx].completedAt = new Date().toISOString();
    // add a system transcript entry for visibility
    items[idx].transcript = items[idx].transcript || [];
    items[idx].transcript.push({ t: Date.now(), speaker: 'system', text: 'Session completed' });
    await writeSessions(items);
    return res.status(200).send(items[idx]);
  } catch (e) {
    return res.status(500).send({ message: "internal error" });
  }
});

// Mark participant joined (customer/doctor)
router.post("/:id/join", async (req, res) => {
  try {
    const { role } = req.body || {};
    if (role !== 'customer' && role !== 'doctor') return res.status(400).send({ message: "role must be customer or doctor" });
    const items = await readSessions();
    const idx = items.findIndex(s => s._id === req.params.id);
    if (idx === -1) return res.status(404).send({ message: "not found" });
    items[idx].joined = items[idx].joined || { customer: false, doctor: false };
    items[idx].joined[role] = true;
    await writeSessions(items);
    return res.status(200).send(items[idx]);
  } catch (e) {
    return res.status(500).send({ message: "internal error" });
  }
});

// Append transcript line
router.post("/:id/transcript", async (req, res) => {
  try {
    const { speaker, text, lang, speakerName, isPartial } = req.body || {};
    if (!speaker || !text) return res.status(400).send({ message: "speaker and text required" });
    const items = await readSessions();
    const idx = items.findIndex(s => s._id === req.params.id);
    if (idx === -1) return res.status(404).send({ message: "not found" });
    const now = Date.now();
    if (isPartial) {
      items[idx].partials = items[idx].partials || {};
      items[idx].partials[speaker] = { t: now, speaker, speakerName: speakerName || null, text, lang: lang || null };
      await writeSessions(items);
      try { sse.broadcast(items[idx]._id, 'partial', items[idx].partials[speaker]); } catch {}
      return res.status(201).send(items[idx].partials[speaker]);
    } else {
      items[idx].transcript = items[idx].transcript || [];
      const entry = { t: now, speaker, speakerName: speakerName || null, text, lang: lang || null };
      items[idx].transcript.push(entry);
      // clear any partial for this speaker when final arrives
      items[idx].partials = items[idx].partials || {};
      delete items[idx].partials[speaker];
      // update lightweight sentiment cache for UI
      try {
        const recent = items[idx].transcript.slice(-12).map(e => e.text).join(' \n ');
        items[idx].sentiment = analyzeSentiment(recent);
      } catch {}
      await writeSessions(items);
      try { sse.broadcast(items[idx]._id, 'final', entry); } catch {}
      try { sse.broadcast(items[idx]._id, 'partial', { speaker, text: '' }); } catch {}
      return res.status(201).send(entry);
    }
  } catch (e) {
    return res.status(500).send({ message: "internal error" });
  }
});

// Read transcript
router.get("/:id/transcript", async (req, res) => {
  try {
    const items = await readSessions();
    const one = items.find(s => s._id === req.params.id);
    if (!one) return res.status(404).send({ message: "not found" });
    return res.status(200).send(one.transcript || []);
  } catch (e) {
    return res.status(500).send({ message: "internal error" });
  }
});

// Read current partials
router.get("/:id/partials", async (req, res) => {
  try {
    const items = await readSessions();
    const one = items.find(s => s._id === req.params.id);
    if (!one) return res.status(404).send({ message: "not found" });
    return res.status(200).send(one.partials || {});
  } catch (e) {
    return res.status(500).send({ message: "internal error" });
  }
});

// SSE stream for real-time session updates
router.get('/:id/stream', async (req, res) => {
  try {
    const items = await readSessions();
    const one = items.find(s => s._id === req.params.id);
    if (!one) return res.status(404).send({ message: 'not found' });
  } catch(e) {}
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders && res.flushHeaders();
  try { sse.subscribe(req.params.id, res); } catch {}
  res.write(`event: hello\n` + `data: ${JSON.stringify({ ok: true })}\n\n`);
  req.on('close', () => {
    try { sse.unsubscribe(req.params.id, res); } catch {}
  });
});

// --- Reflexive suggestions & summary helpers ---
// moved to ../ai/reflex

// Generate or refresh suggestions for a session
router.post("/:id/suggest", async (req, res) => {
  try {
    const items = await readSessions();
    const idx = items.findIndex(s => s._id === req.params.id);
    if (idx === -1) return res.status(404).send({ message: 'not found' });
    const { suggestions, sentiment } = generateHeuristicSuggestions(items[idx].transcript || []);
    items[idx].suggestions = suggestions;
    items[idx].sentiment = sentiment;
    await writeSessions(items);
    try { sse.broadcast(items[idx]._id, 'suggestions', { suggestions, sentiment }); } catch {}
    return res.status(200).send({ suggestions, sentiment });
  } catch (e) {
    return res.status(500).send({ message: 'internal error' });
  }
});

// Read current suggestions
router.get("/:id/suggestions", async (req, res) => {
  try {
    const items = await readSessions();
    const one = items.find(s => s._id === req.params.id);
    if (!one) return res.status(404).send({ message: 'not found' });
    const suggestions = one.suggestions || [];
    const sentiment = one.sentiment || 'Neutral';
    return res.status(200).send({ suggestions, sentiment });
  } catch (e) {
    return res.status(500).send({ message: 'internal error' });
  }
});

// Feedback endpoints: accept/edit/delete suggestion
router.post("/:id/suggestions/:sid/accept", async (req, res) => {
  try {
    const items = await readSessions();
    const idx = items.findIndex(s => s._id === req.params.id);
    if (idx === -1) return res.status(404).send({ message: 'not found' });
    items[idx].suggestions = (items[idx].suggestions || []).map(s => s.id === req.params.sid ? { ...s, status: 'accepted', acceptedAt: Date.now() } : s);
    items[idx].events = items[idx].events || [];
    items[idx].events.push({ t: Date.now(), type: 'suggestion.accept', id: req.params.sid });
    await writeSessions(items);
    try { sse.broadcast(items[idx]._id, 'suggestions', { suggestions: items[idx].suggestions, sentiment: items[idx].sentiment || 'Neutral' }); } catch {}
    return res.status(200).send({ ok: true });
  } catch (e) {
    return res.status(500).send({ message: 'internal error' });
  }
});

router.post("/:id/suggestions/:sid/edit", async (req, res) => {
  try {
    const { text } = req.body || {};
    if (!text) return res.status(400).send({ message: 'text required' });
    const items = await readSessions();
    const idx = items.findIndex(s => s._id === req.params.id);
    if (idx === -1) return res.status(404).send({ message: 'not found' });
    items[idx].suggestions = (items[idx].suggestions || []).map(s => s.id === req.params.sid ? { ...s, text, status: 'edited', editedAt: Date.now() } : s);
    items[idx].events = items[idx].events || [];
    items[idx].events.push({ t: Date.now(), type: 'suggestion.edit', id: req.params.sid });
    await writeSessions(items);
    try { sse.broadcast(items[idx]._id, 'suggestions', { suggestions: items[idx].suggestions, sentiment: items[idx].sentiment || 'Neutral' }); } catch {}
    return res.status(200).send({ ok: true });
  } catch (e) {
    return res.status(500).send({ message: 'internal error' });
  }
});

router.post("/:id/suggestions/:sid/delete", async (req, res) => {
  try {
    const items = await readSessions();
    const idx = items.findIndex(s => s._id === req.params.id);
    if (idx === -1) return res.status(404).send({ message: 'not found' });
    items[idx].suggestions = (items[idx].suggestions || []).filter(s => s.id !== req.params.sid);
    items[idx].events = items[idx].events || [];
    items[idx].events.push({ t: Date.now(), type: 'suggestion.delete', id: req.params.sid });
    await writeSessions(items);
    try { sse.broadcast(items[idx]._id, 'suggestions', { suggestions: items[idx].suggestions, sentiment: items[idx].sentiment || 'Neutral' }); } catch {}
    return res.status(200).send({ ok: true });
  } catch (e) {
    return res.status(500).send({ message: 'internal error' });
  }
});

// Summary endpoint (good-to-have)
router.get("/:id/summary", async (req, res) => {
  try {
    const items = await readSessions();
    const one = items.find(s => s._id === req.params.id);
    if (!one) return res.status(404).send({ message: 'not found' });
    const transcript = one.transcript || [];
    const contextText = transcript.map(e => `${e.speakerName || e.speaker}: ${e.text}`).join('\n');
    const signals = detectSignals(contextText);
    const flags = Object.entries(signals).filter(([,v]) => v).map(([k]) => k);
    const summary = [
      'Consultation Summary:',
      `Total exchanges: ${transcript.length}`,
      flags.length ? `Key medical mentions: ${flags.join(', ')}` : 'Key medical mentions: none detected',
    ].join('\n');
    return res.status(200).send({ summary, flags, transcript });
  } catch (e) {
    return res.status(500).send({ message: 'internal error' });
  }
});

module.exports = router;
