# Deno + Observability Stack Setup Guide

---

## 1️⃣ Update Ubuntu and Install Required Packages

```bash
sudo apt update -y
sudo apt install -y curl unzip docker.io docker-compose git net-tools
sudo systemctl enable docker
sudo systemctl start docker
```

---

## 2️⃣ Install Deno

```bash
curl -fsSL https://deno.land/install.sh | sh
export DENO_INSTALL="/home/ubuntu/.deno"
export PATH="$DENO_INSTALL/bin:$PATH"
denor --version
```

> Ensure `/usr/local/bin` points to Deno for systemd:

```bash
sudo ln -s /home/ubuntu/.deno/bin/deno /usr/local/bin/deno
```

---

## 3️⃣ Project Directory Structure

```bash
mkdir -p ~/observability-demo/logs
cd ~/observability-demo

# Files to create:
# server.ts, server2.ts, server3.ts
# docker-compose.yml
# loki/, prometheus/, tempo/, otelcol/
# logs/
```

---

## 4️⃣ Create Deno Servers

### server.ts (Port 8002)

```ts
import { metrics, trace } from "npm:@opentelemetry/api@1";

const tracer = trace.getTracer("server1", "1.0.0");
const meter = metrics.getMeter("server1", "1.0.0");
const requestCounter = meter.createCounter("http_requests_total");
const requestDuration = meter.createHistogram("http_request_duration_ms");

function sleep(ms: number) { return new Promise(res => setTimeout(res, ms)); }

console.log("Starting Deno server on :8002");

Deno.serve({ port: 8002 }, (req) => {
  const startTime = performance.now();

  return tracer.startActiveSpan("handle_request", async (span) => {
    try {
      const url = new URL(req.url);
      const path = url.pathname.replace(/^\/+/,'');
      span.setAttribute("http.route", path);
      span.setAttribute("http.method", req.method);

      span.addEvent("request_started");
      await sleep(Math.random() * 100);
      span.addEvent("processing_completed");

      const body = `Hello from Server1: ${path || "/"}!
`;
      console.log(`Responding to ${req.method} ${path}: ${body.trim()}`);
      const response = new Response(body, { headers: { "Content-Type": "text/plain" } });

      requestCounter.add(1, { method: req.method, path });
      requestDuration.record(performance.now() - startTime, { method: req.method, path });
      span.setAttribute("request.duration_ms", performance.now() - startTime);

      return response;
    } catch (err) {
      span.recordException(err);
      return new Response("Internal Server Error", { status: 500 });
    } finally {
      span.end();
    }
  });
});
```

### server2.ts and server3.ts

* Change `tracer = trace.getTracer("server2", ...)` or `server3`
* Change `port` to 8003 or 8004
* Update console message and response text accordingly

---

## 5️⃣ Create Logs Directory

```bash
mkdir -p logs
```

---

## 6️⃣ Start Deno Servers with Logging

```bash
nohup deno run --allow-net server.ts > logs/server.log 2>&1 &
nohup deno run --allow-net server2.ts > logs/server2.log 2>&1 &
nohup deno run --allow-net server3.ts > logs/server3.log 2>&1 &
```

Check running servers:

```bash
ss -tulnp | grep deno
curl http://<YOUR_IP>:8002/about
curl http://<YOUR_IP>:8003/about
curl http://<YOUR_IP>:8004/about
```

---

## 7️⃣ Docker Observability Stack

### docker-compose.yml

```yaml
version: "3.8"

services:
  grafana:
    image: grafana/grafana:latest
    container_name: grafana
    ports:
      - "3000:3000"
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin
    volumes:
      - grafana-data:/var/lib/grafana
    depends_on:
      - loki
      - tempo
      - prometheus

  loki:
    image: grafana/loki:2.9.0
    container_name: loki
    ports:
      - "3100:3100"
    volumes:
      - ./loki:/etc/loki
    command: -config.file=/etc/loki/loki-config.yaml

  tempo:
    image: grafana/tempo:2.8.2
    container_name: tempo
    ports:
      - "3200:3200"
      - "4317:4317"
    volumes:
      - ./tempo:/etc/tempo

  prometheus:
    image: prom/prometheus:latest
    container_name: prometheus
    ports:
      - "9090:9090"
    volumes:
      - ./prometheus:/etc/prometheus

  otel-collector:
    image: otel/opentelemetry-collector-contrib:latest
    container_name: otelcol
    ports:
      - "4317:4317"
      - "4318:4318"
      - "8888:8888"
    volumes:
      - ./otelcol:/etc/otelcol
```

### otelcol-config.yaml

```yaml
receivers:
  otlp:
    protocols:
      grpc:
      http:

exporters:
  prometheus:
    endpoint: "0.0.0.0:8888"
  loki:
    endpoint: "http://loki:3100/loki/api/v1/push"
  tempo:
    endpoint: "tempo:4317"

service:
  pipelines:
    metrics:
      receivers: [otlp]
      exporters: [prometheus]
    traces:
      receivers: [otlp]
      exporters: [tempo]
```

---

## 8️⃣ Start Docker Observability Stack

```bash
docker-compose up -d
docker ps
```

---

## 9️⃣ Test Servers

```bash
curl http://<YOUR_IP>:8002/about
curl http://<YOUR_IP>:8003/about
curl http://<YOUR_IP>:8004/about

# Check logs
tail -f logs/server.log
tail -f logs/server2.log
tail -f logs/server3.log
```

---

## 🔟 Configure Grafana Datasources

* Open Grafana: `http://<YOUR_IP>:3000/`
  Username: `admin`, Password: `admin`
* Add datasources:

  * Prometheus: `http://prometheus:9090`
  * Loki: `http://loki:3100`
  * Tempo: `http://tempo:3200`
* Import dashboards or create custom dashboards.

---

✅ **All steps from scratch to running multiple Deno servers with OpenTelemetry and a full observability stack completed.**

