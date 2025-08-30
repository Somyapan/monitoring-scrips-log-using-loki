import { metrics, trace } from "npm:@opentelemetry/api@1";

// Initialize tracer and meter
const tracer = trace.getTracer("server3", "1.0.0");
const meter = metrics.getMeter("server3", "1.0.0");

// Metrics
const requestCounter = meter.createCounter("http_requests_total", {
  description: "Count of HTTP requests",
});

const requestDuration = meter.createHistogram("http_request_duration_ms", {
  description: "HTTP request duration in milliseconds",
  unit: "ms",
});

// Helper sleep function
function sleep(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}

// Start Deno server
console.log("Starting Deno server3 on :8004 (OTEL_DENO must be true to auto-export)");

Deno.serve({ port: 8004 }, (req) => {
  const startTime = performance.now();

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

      // Build response
      const body = `Hello from Server3: ${path || "/"}!\n`;
      console.log(`Responding to ${req.method} ${path}: ${body.trim()}`); // log each request
      const response = new Response(body, { headers: { "Content-Type": "text/plain" } });

      // Metrics
      requestCounter.add(1, { method: req.method, path, status: 200 });
      const duration = performance.now() - startTime;
      requestDuration.record(duration, { method: req.method, path });
      span.setAttribute("request.duration_ms", duration);

      return response;
    } catch (error) {
      if (error instanceof Error) {
        span.recordException(error);
        console.error("Error handling request:", error);
      }
      return new Response("Internal Server Error", { status: 500 });
    } finally {
      span.end();
    }
  });
});

