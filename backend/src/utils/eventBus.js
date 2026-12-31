// Lightweight Server-Sent Events (SSE) hub — zero external dependencies

const clients = new Set();
const recentEvents = [];
const MAX_RECENT = 30;

function formatSseMessage(eventName, data) {
  return `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
}

function subscribeClient(res) {
  clients.add(res);
  res.write(
    formatSseMessage("connected", {
      status: "ok",
      connectedClients: clients.size,
      at: new Date().toISOString(),
    })
  );

  return () => {
    clients.delete(res);
  };
}

function broadcastEvent(eventName, payload) {
  const enriched = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: eventName,
    payload,
    at: new Date().toISOString(),
  };

  recentEvents.unshift(enriched);
  if (recentEvents.length > MAX_RECENT) {
    recentEvents.length = MAX_RECENT;
  }

  const raw = formatSseMessage(eventName, enriched);
  for (const client of clients) {
    try {
      client.write(raw);
    } catch {
      clients.delete(client);
    }
  }
  return enriched;
}

function getRealtimeStats() {
  return {
    connectedClients: clients.size,
    recentEventsCount: recentEvents.length,
    recentEvents: [...recentEvents],
    transport: "Server-Sent Events (SSE)",
  };
}

module.exports = {
  subscribeClient,
  broadcastEvent,
  getRealtimeStats,
};
