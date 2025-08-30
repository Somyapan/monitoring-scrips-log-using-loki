// server.ts
import { metrics, trace } from "npm:@opentelemetry/api@1";

// Create tracer and meter
const tracer = trace.getTracer("deno-server", "1.0.0");
const meter = metrics.getMeter("deno-server", "1.0.0");

// Create metrics
const requestCounter = meter.createCounter("http_requests_total", {
  description: "Total number of HTTP requests",
});
const requestDuration = meter.createHistogram("http_request_duration_ms", {
  description: "HTTP request duration in milliseconds",
  unit: "ms",
});

// helper: sleep
function sleep(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}

console.log("Starting Deno server on :8000 (OTEL_DENO must be true to auto-export)");

// Deno.serve handler
Deno.serve({ port: 8002 }, (req) => {
  const startTime = performance.now();

  // startActiveSpan (activates context for nested telemetry)
  return tracer.startActiveSpan("handle_request", async (span) => {
    try {
      const url = new URL(req.url);
      const path = url.pathname === "/" ? "/" : url.pathname.replace(/^\/+/, "");
      span.setAttribute("http.route", path);
      span.setAttribute("http.method", req.method);
      span.updateName(`${req.method} ${path}`);

      span.addEvent("request_started", { timestamp: startTime, request_path: path });

      // Simulate processing
      const waitTime = Math.random() * 100;
      await sleep(waitTime);

      span.addEvent("processing_completed");

      // build response
      const body = `Hello from ${path || "/" }!\n`;
      console.log(`[${new Date().toISOString()}] Response: ${body.trim()}`);
      const response = new Response(body, { headers: { "Content-Type": "text/plain" } });

      // metrics
      requestCounter.add(1, { method: req.method, path, status: 200 });
      const duration = performance.now() - startTime;
      requestDuration.record(duration, { method: req.method, path });
      span.setAttribute("request.duration_ms", duration);

      return response;
    } catch (error) {
      if (error instanceof Error) {
        span.recordException(error);
        span.setStatus({ code: trace.SpanStatusCode.ERROR, message: error.message });
      }
      return new Response("Internal Server Error", { status: 500 });
    } finally {
      span.end();
    }
  });
});

