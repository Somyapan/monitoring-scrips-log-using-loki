// server.ts
import { metrics, trace } from "npm:@opentelemetry/api@1";
// Create tracer and meter
const tracer = trace.getTracer("deno-server", "1.0.0");
const meter = metrics.getMeter("deno-server", "1.0.0");
// Create metrics
const requestCounter = meter.createCounter("http_requests_total", {
  description: "Total number of HTTP requests"
});
const requestDuration = meter.createHistogram("http_request_duration_ms", {
  description: "HTTP request duration in milliseconds",
  unit: "ms"
});
// helper: sleep
function sleep(ms) {
  return new Promise((res)=>setTimeout(res, ms));
}
console.log("Starting Deno server on :8000 (OTEL_DENO must be true to auto-export)");
// Deno.serve handler
Deno.serve({
  port: 8000
}, (req)=>{
  const startTime = performance.now();
  // startActiveSpan (activates context for nested telemetry)
  return tracer.startActiveSpan("handle_request", async (span)=>{
    try {
      const url = new URL(req.url);
      const path = url.pathname === "/" ? "/" : url.pathname.replace(/^\/+/, "");
      span.setAttribute("http.route", path);
      span.setAttribute("http.method", req.method);
      span.updateName(`${req.method} ${path}`);
      span.addEvent("request_started", {
        timestamp: startTime,
        request_path: path
      });
      // Simulate processing
      const waitTime = Math.random() * 100;
      await sleep(waitTime);
      span.addEvent("processing_completed");
      // build response
      const body = `Hello from ${path || "/"}!\n`;
      const response = new Response(body, {
        headers: {
          "Content-Type": "text/plain"
        }
      });
      // metrics
      requestCounter.add(1, {
        method: req.method,
        path,
        status: 200
      });
      const duration = performance.now() - startTime;
      requestDuration.record(duration, {
        method: req.method,
        path
      });
      span.setAttribute("request.duration_ms", duration);
      return response;
    } catch (error) {
      if (error instanceof Error) {
        span.recordException(error);
        span.setStatus({
          code: trace.SpanStatusCode.ERROR,
          message: error.message
        });
      }
      return new Response("Internal Server Error", {
        status: 500
      });
    } finally{
      span.end();
    }
  });
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImZpbGU6Ly8vaG9tZS91YnVudHUvc2VydmVyLnRzIl0sInNvdXJjZXNDb250ZW50IjpbIi8vIHNlcnZlci50c1xuaW1wb3J0IHsgbWV0cmljcywgdHJhY2UgfSBmcm9tIFwibnBtOkBvcGVudGVsZW1ldHJ5L2FwaUAxXCI7XG5cbi8vIENyZWF0ZSB0cmFjZXIgYW5kIG1ldGVyXG5jb25zdCB0cmFjZXIgPSB0cmFjZS5nZXRUcmFjZXIoXCJkZW5vLXNlcnZlclwiLCBcIjEuMC4wXCIpO1xuY29uc3QgbWV0ZXIgPSBtZXRyaWNzLmdldE1ldGVyKFwiZGVuby1zZXJ2ZXJcIiwgXCIxLjAuMFwiKTtcblxuLy8gQ3JlYXRlIG1ldHJpY3NcbmNvbnN0IHJlcXVlc3RDb3VudGVyID0gbWV0ZXIuY3JlYXRlQ291bnRlcihcImh0dHBfcmVxdWVzdHNfdG90YWxcIiwge1xuICBkZXNjcmlwdGlvbjogXCJUb3RhbCBudW1iZXIgb2YgSFRUUCByZXF1ZXN0c1wiLFxufSk7XG5jb25zdCByZXF1ZXN0RHVyYXRpb24gPSBtZXRlci5jcmVhdGVIaXN0b2dyYW0oXCJodHRwX3JlcXVlc3RfZHVyYXRpb25fbXNcIiwge1xuICBkZXNjcmlwdGlvbjogXCJIVFRQIHJlcXVlc3QgZHVyYXRpb24gaW4gbWlsbGlzZWNvbmRzXCIsXG4gIHVuaXQ6IFwibXNcIixcbn0pO1xuXG4vLyBoZWxwZXI6IHNsZWVwXG5mdW5jdGlvbiBzbGVlcChtczogbnVtYmVyKSB7XG4gIHJldHVybiBuZXcgUHJvbWlzZSgocmVzKSA9PiBzZXRUaW1lb3V0KHJlcywgbXMpKTtcbn1cblxuY29uc29sZS5sb2coXCJTdGFydGluZyBEZW5vIHNlcnZlciBvbiA6ODAwMCAoT1RFTF9ERU5PIG11c3QgYmUgdHJ1ZSB0byBhdXRvLWV4cG9ydClcIik7XG5cbi8vIERlbm8uc2VydmUgaGFuZGxlclxuRGVuby5zZXJ2ZSh7IHBvcnQ6IDgwMDAgfSwgKHJlcSkgPT4ge1xuICBjb25zdCBzdGFydFRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcblxuICAvLyBzdGFydEFjdGl2ZVNwYW4gKGFjdGl2YXRlcyBjb250ZXh0IGZvciBuZXN0ZWQgdGVsZW1ldHJ5KVxuICByZXR1cm4gdHJhY2VyLnN0YXJ0QWN0aXZlU3BhbihcImhhbmRsZV9yZXF1ZXN0XCIsIGFzeW5jIChzcGFuKSA9PiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHVybCA9IG5ldyBVUkwocmVxLnVybCk7XG4gICAgICBjb25zdCBwYXRoID0gdXJsLnBhdGhuYW1lID09PSBcIi9cIiA/IFwiL1wiIDogdXJsLnBhdGhuYW1lLnJlcGxhY2UoL15cXC8rLywgXCJcIik7XG4gICAgICBzcGFuLnNldEF0dHJpYnV0ZShcImh0dHAucm91dGVcIiwgcGF0aCk7XG4gICAgICBzcGFuLnNldEF0dHJpYnV0ZShcImh0dHAubWV0aG9kXCIsIHJlcS5tZXRob2QpO1xuICAgICAgc3Bhbi51cGRhdGVOYW1lKGAke3JlcS5tZXRob2R9ICR7cGF0aH1gKTtcblxuICAgICAgc3Bhbi5hZGRFdmVudChcInJlcXVlc3Rfc3RhcnRlZFwiLCB7IHRpbWVzdGFtcDogc3RhcnRUaW1lLCByZXF1ZXN0X3BhdGg6IHBhdGggfSk7XG5cbiAgICAgIC8vIFNpbXVsYXRlIHByb2Nlc3NpbmdcbiAgICAgIGNvbnN0IHdhaXRUaW1lID0gTWF0aC5yYW5kb20oKSAqIDEwMDtcbiAgICAgIGF3YWl0IHNsZWVwKHdhaXRUaW1lKTtcblxuICAgICAgc3Bhbi5hZGRFdmVudChcInByb2Nlc3NpbmdfY29tcGxldGVkXCIpO1xuXG4gICAgICAvLyBidWlsZCByZXNwb25zZVxuICAgICAgY29uc3QgYm9keSA9IGBIZWxsbyBmcm9tICR7cGF0aCB8fCBcIi9cIiB9IVxcbmA7XG4gICAgICBjb25zdCByZXNwb25zZSA9IG5ldyBSZXNwb25zZShib2R5LCB7IGhlYWRlcnM6IHsgXCJDb250ZW50LVR5cGVcIjogXCJ0ZXh0L3BsYWluXCIgfSB9KTtcblxuICAgICAgLy8gbWV0cmljc1xuICAgICAgcmVxdWVzdENvdW50ZXIuYWRkKDEsIHsgbWV0aG9kOiByZXEubWV0aG9kLCBwYXRoLCBzdGF0dXM6IDIwMCB9KTtcbiAgICAgIGNvbnN0IGR1cmF0aW9uID0gcGVyZm9ybWFuY2Uubm93KCkgLSBzdGFydFRpbWU7XG4gICAgICByZXF1ZXN0RHVyYXRpb24ucmVjb3JkKGR1cmF0aW9uLCB7IG1ldGhvZDogcmVxLm1ldGhvZCwgcGF0aCB9KTtcbiAgICAgIHNwYW4uc2V0QXR0cmlidXRlKFwicmVxdWVzdC5kdXJhdGlvbl9tc1wiLCBkdXJhdGlvbik7XG5cbiAgICAgIHJldHVybiByZXNwb25zZTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgaWYgKGVycm9yIGluc3RhbmNlb2YgRXJyb3IpIHtcbiAgICAgICAgc3Bhbi5yZWNvcmRFeGNlcHRpb24oZXJyb3IpO1xuICAgICAgICBzcGFuLnNldFN0YXR1cyh7IGNvZGU6IHRyYWNlLlNwYW5TdGF0dXNDb2RlLkVSUk9SLCBtZXNzYWdlOiBlcnJvci5tZXNzYWdlIH0pO1xuICAgICAgfVxuICAgICAgcmV0dXJuIG5ldyBSZXNwb25zZShcIkludGVybmFsIFNlcnZlciBFcnJvclwiLCB7IHN0YXR1czogNTAwIH0pO1xuICAgIH0gZmluYWxseSB7XG4gICAgICBzcGFuLmVuZCgpO1xuICAgIH1cbiAgfSk7XG59KTtcblxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVk7QUFDWixTQUFTLE9BQU8sRUFBRSxLQUFLLFFBQVEsMkJBQTJCO0FBRTFELDBCQUEwQjtBQUMxQixNQUFNLFNBQVMsTUFBTSxTQUFTLENBQUMsZUFBZTtBQUM5QyxNQUFNLFFBQVEsUUFBUSxRQUFRLENBQUMsZUFBZTtBQUU5QyxpQkFBaUI7QUFDakIsTUFBTSxpQkFBaUIsTUFBTSxhQUFhLENBQUMsdUJBQXVCO0VBQ2hFLGFBQWE7QUFDZjtBQUNBLE1BQU0sa0JBQWtCLE1BQU0sZUFBZSxDQUFDLDRCQUE0QjtFQUN4RSxhQUFhO0VBQ2IsTUFBTTtBQUNSO0FBRUEsZ0JBQWdCO0FBQ2hCLFNBQVMsTUFBTSxFQUFVO0VBQ3ZCLE9BQU8sSUFBSSxRQUFRLENBQUMsTUFBUSxXQUFXLEtBQUs7QUFDOUM7QUFFQSxRQUFRLEdBQUcsQ0FBQztBQUVaLHFCQUFxQjtBQUNyQixLQUFLLEtBQUssQ0FBQztFQUFFLE1BQU07QUFBSyxHQUFHLENBQUM7RUFDMUIsTUFBTSxZQUFZLFlBQVksR0FBRztFQUVqQywyREFBMkQ7RUFDM0QsT0FBTyxPQUFPLGVBQWUsQ0FBQyxrQkFBa0IsT0FBTztJQUNyRCxJQUFJO01BQ0YsTUFBTSxNQUFNLElBQUksSUFBSSxJQUFJLEdBQUc7TUFDM0IsTUFBTSxPQUFPLElBQUksUUFBUSxLQUFLLE1BQU0sTUFBTSxJQUFJLFFBQVEsQ0FBQyxPQUFPLENBQUMsUUFBUTtNQUN2RSxLQUFLLFlBQVksQ0FBQyxjQUFjO01BQ2hDLEtBQUssWUFBWSxDQUFDLGVBQWUsSUFBSSxNQUFNO01BQzNDLEtBQUssVUFBVSxDQUFDLEdBQUcsSUFBSSxNQUFNLENBQUMsQ0FBQyxFQUFFLE1BQU07TUFFdkMsS0FBSyxRQUFRLENBQUMsbUJBQW1CO1FBQUUsV0FBVztRQUFXLGNBQWM7TUFBSztNQUU1RSxzQkFBc0I7TUFDdEIsTUFBTSxXQUFXLEtBQUssTUFBTSxLQUFLO01BQ2pDLE1BQU0sTUFBTTtNQUVaLEtBQUssUUFBUSxDQUFDO01BRWQsaUJBQWlCO01BQ2pCLE1BQU0sT0FBTyxDQUFDLFdBQVcsRUFBRSxRQUFRLElBQUssR0FBRyxDQUFDO01BQzVDLE1BQU0sV0FBVyxJQUFJLFNBQVMsTUFBTTtRQUFFLFNBQVM7VUFBRSxnQkFBZ0I7UUFBYTtNQUFFO01BRWhGLFVBQVU7TUFDVixlQUFlLEdBQUcsQ0FBQyxHQUFHO1FBQUUsUUFBUSxJQUFJLE1BQU07UUFBRTtRQUFNLFFBQVE7TUFBSTtNQUM5RCxNQUFNLFdBQVcsWUFBWSxHQUFHLEtBQUs7TUFDckMsZ0JBQWdCLE1BQU0sQ0FBQyxVQUFVO1FBQUUsUUFBUSxJQUFJLE1BQU07UUFBRTtNQUFLO01BQzVELEtBQUssWUFBWSxDQUFDLHVCQUF1QjtNQUV6QyxPQUFPO0lBQ1QsRUFBRSxPQUFPLE9BQU87TUFDZCxJQUFJLGlCQUFpQixPQUFPO1FBQzFCLEtBQUssZUFBZSxDQUFDO1FBQ3JCLEtBQUssU0FBUyxDQUFDO1VBQUUsTUFBTSxNQUFNLGNBQWMsQ0FBQyxLQUFLO1VBQUUsU0FBUyxNQUFNLE9BQU87UUFBQztNQUM1RTtNQUNBLE9BQU8sSUFBSSxTQUFTLHlCQUF5QjtRQUFFLFFBQVE7TUFBSTtJQUM3RCxTQUFVO01BQ1IsS0FBSyxHQUFHO0lBQ1Y7RUFDRjtBQUNGIn0=
// denoCacheMetadata=8231824359774030716,13574874038109122069