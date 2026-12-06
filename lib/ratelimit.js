// Best-effort per-visitor limit so a public link can't run up AI costs.
const hits = new Map();

export function limited(ip, perHour = Number(process.env.RATE_LIMIT_PER_HOUR || 20)) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 3_600_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > perHour;
}
