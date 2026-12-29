# BOYZZ WS Proxy

Independent WebSocket relay for BOYZZ services. It runs on Google Cloud Run and forwards only explicitly configured WebSocket paths to their upstream WebSocket inbounds.

This repository is a separate deployment from Vortex WS Proxy. It does not share runtime configuration, secrets, Cloud Run service names, or upstream route values with the Vortex deployment.

## Routing

Routes are supplied at runtime through `ROUTES_JSON`. There are intentionally no production VPS addresses in this repository.

Example for local testing only:

```json
{
  "/route-a": "ws://127.0.0.1:10000/route-a",
  "/route-b": "wss://your-upstream.example/route-b"
}
```

Each key is the exact incoming path. Each value must be a `ws://` or `wss://` upstream URL. Configure the real BOYZZ VPS addresses and paths only after the corresponding Xray/WebSocket inbounds and firewall rules are ready. This proxy does not create or modify upstream inbounds.

## Local run

Requirements: Node.js 20+.

```bash
cp .env.example .env
npm install
# Set ROUTES_JSON and, in shared environments, a strong PROXY_TOKEN.
npm start
```

Health check: `GET /healthz`.

If `PROXY_TOKEN` is configured, clients must send `X-Boyzz-Token: <token>` or `Authorization: Bearer <token>` during the WebSocket handshake. Confirm that the client supports the custom header before enabling token authentication.

## Checks

Run the built-in Node.js tests and syntax check:

\`\`\`bash
npm install
npm test
npm run check
\`\`\`

The tests cover JavaScript syntax and fail-fast validation of malformed route configuration. They do not replace end-to-end testing against the actual BOYZZ VPS inbounds.

## Container

```bash
docker build -t boyzz-ws-proxy .
docker run --rm -p 8080:8080 \
  -e 'ROUTES_JSON={"/route-a":"ws://127.0.0.1:10000/route-a"}' \
  boyzz-ws-proxy
```

## Google Cloud Run

The included `cloudbuild.yaml` builds and deploys a service named `boyzz-ws-proxy` to `us-central1`. Change the region if latency testing indicates another region is better.

Before deployment:
1. Select the intended Google Cloud project with `gcloud`.
2. Enable Cloud Run, Cloud Build, and Artifact Registry APIs (and configure image repository access as required by your project).
3. Configure `ROUTES_JSON` with BOYZZ upstreams in the Cloud Run service.
4. Store `PROXY_TOKEN` in Secret Manager and mount it as an environment variable if client-level token authentication is required.
5. Set a suitable Cloud Run request timeout for long-lived WebSocket sessions.

Build and deploy:

```bash
gcloud builds submit --config cloudbuild.yaml
```

Do not commit real tokens or production VPS addresses. Cloud Run service-level IAM authentication is separate from this application's optional WebSocket token.

## Security and operations

- Prefer `wss://` upstreams with valid certificates. TLS certificate validation is enabled.
- Plain `ws://` traffic is not encrypted between Cloud Run and the upstream VPS.
- Restrict upstream firewall access to the required source/network design.
- Use a strong token if the client can send the handshake header; never put secrets in URL paths.
- The relay applies a payload limit and a bounded-buffer policy to avoid unbounded memory growth under slow peers.
- Cloud Run WebSocket connections are long-lived HTTP requests and remain subject to request timeout and instance lifecycle limits. Clients should reconnect with backoff.
- Load-test latency and stability on the target mobile networks before rollout.
- This relay forwards WebSocket frames; it does not implement VLESS authentication. The upstream Xray service remains responsible for VLESS UUID/authentication.

## Deployment boundary

This repository only prepares the BOYZZ proxy application. It does not create a Cloud Run service, configure DNS/TLS, change firewall rules, or modify any VPS. Those actions require the BOYZZ Google Cloud project and upstream details.
