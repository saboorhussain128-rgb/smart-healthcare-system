// Lightweight HTTP load test script (zero external dependencies)
// Usage: npm run loadtest   (defaults to http://localhost:5000/api/health)

const targetUrl = process.argv[2] || "http://localhost:5000/api/health";
const totalRequests = Number(process.argv[3]) || 100;
const concurrency = Number(process.argv[4]) || 10;

async function runLoadTest() {
  console.log(`[LoadTest] Target: ${targetUrl}`);
  console.log(`[LoadTest] Requests: ${totalRequests} | Concurrency: ${concurrency}`);

  const durations = [];
  let succeeded = 0;
  let failed = 0;
  let nextIndex = 0;
  const startedAt = Date.now();

  async function worker() {
    while (nextIndex < totalRequests) {
      nextIndex += 1;
      const reqStart = performance.now();
      try {
        const res = await fetch(targetUrl);
        if (res.ok) succeeded += 1;
        else failed += 1;
        await res.arrayBuffer();
      } catch {
        failed += 1;
      }
      durations.push(performance.now() - reqStart);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const totalTimeMs = Date.now() - startedAt;
  durations.sort((a, b) => a - b);
  const avg = durations.reduce((s, d) => s + d, 0) / Math.max(1, durations.length);
  const p95 = durations[Math.floor(durations.length * 0.95)] || 0;
  const rps = (totalRequests / Math.max(1, totalTimeMs)) * 1000;

  console.log(`[LoadTest] Done in ${totalTimeMs}ms`);
  console.log(`[LoadTest] Success: ${succeeded} | Failed: ${failed}`);
  console.log(`[LoadTest] Avg: ${avg.toFixed(1)}ms | p95: ${p95.toFixed(1)}ms | RPS: ${rps.toFixed(1)}`);
}

runLoadTest();
