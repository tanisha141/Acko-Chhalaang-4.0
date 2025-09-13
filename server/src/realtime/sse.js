const clientsBySession = new Map(); // sessionId => Set<res>

function subscribe(sessionId, res) {
  if (!clientsBySession.has(sessionId)) clientsBySession.set(sessionId, new Set());
  clientsBySession.get(sessionId).add(res);
}

function unsubscribe(sessionId, res) {
  const set = clientsBySession.get(sessionId);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) clientsBySession.delete(sessionId);
}

function broadcast(sessionId, event, data) {
  const set = clientsBySession.get(sessionId);
  if (!set || set.size === 0) return;
  const payload = `event: ${event}\n` +
                  `data: ${JSON.stringify(data)}\n\n`;
  for (const res of set) {
    try { res.write(payload); } catch {}
  }
}

module.exports = { subscribe, unsubscribe, broadcast };
