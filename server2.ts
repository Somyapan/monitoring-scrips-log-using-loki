import { metrics, trace } from "npm:@opentelemetry/api@1";
// Same imports and setup as server1.ts
const tracer = trace.getTracer("server2", "1.0.0");
const meter = metrics.getMeter("server2", "1.0.0");

// Metrics setup is the same
const requestCounter = meter.createCounter("http_requests_total", { description: "Total number of HTTP requests" });
const requestDuration = meter.createHistogram("http_request_duration_ms", { description: "HTTP request duration in milliseconds", unit: "ms" });

function sleep(ms: number) { return new Promise(res => setTimeout(res, ms)); }

console.log("Starting Server2 on :8003");

Deno.serve({ port: 8003 }, (req) => {
  const startTime = performance.now();
  return tracer.startActiveSpan("handle_request", async (span) => {
    try {
      const url = new URL(req.url);
      const path = url.pathname.replace(/^\/+/, "") || "/";
      span.setAttribute("http.route", path);
      span.setAttribute("http.method", req.method);
      span.updateName(`${req.method} ${path}`);
      span.addEvent("request_started", { timestamp: startTime, request_path: path });

      await sleep(Math.random() * 100);
      span.addEvent("processing_completed");

      const body = `Hello from Server2: ${path}\n`;
      console.log(`Server2 responding: ${body.trim()}`);

      requestCounter.add(1, { method: req.method, path, status: 200 });
      const duration = performance.now() - startTime;
      requestDuration.record(duration, { method: req.method, path });
      span.setAttribute("request.duration_ms", duration);

      return new Response(body, { headers: { "Content-Type": "text/plain" } });
    } catch (err) {
      if (err instanceof Error) { span.recordException(err); span.setStatus({ code: trace.SpanStatusCode.ERROR, message: err.message }); }
      return new Response("Internal Server Error", { status: 500 });
    } finally { span.end(); }
  });
});

