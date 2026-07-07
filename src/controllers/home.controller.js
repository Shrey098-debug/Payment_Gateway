const { config } = require("../config")
const { snapshot } = require("../utils/metrics")

/**
 * GET / — API landing page.
 * A small self-contained status page so the service feels alive
 * the moment it boots: version, uptime, environment, live request
 * counter and quick links to docs/health/metrics.
 */
function homeController(req, res) {
    const stats = snapshot()

    // Content negotiation: curl/API clients get JSON, browsers get HTML
    if (req.accepts(["html", "json"]) === "json") {
        return res.status(200).json({
            service: config.app.name,
            tagline: "Secure double-entry ledger & payments engine",
            version: config.app.version,
            environment: config.app.env,
            status: "operational",
            uptime: stats.uptime,
            totalRequests: stats.totalRequests,
            links: { docs: "/docs", health: "/health", metrics: "/metrics", api: "/api/v1" },
        })
    }

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${config.app.name} — API</title>
<style>
  :root { color-scheme: dark; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    background: radial-gradient(ellipse at top, #10182b 0%, #090d17 60%);
    color: #dbe4f3; min-height: 100vh;
    display: flex; align-items: center; justify-content: center; padding: 2rem;
  }
  .card {
    max-width: 640px; width: 100%;
    background: rgba(255,255,255,0.03);
    border: 1px solid rgba(120,150,220,0.18);
    border-radius: 16px; padding: 2.5rem;
    box-shadow: 0 24px 80px rgba(0,0,0,0.5);
  }
  .logo { display: flex; align-items: center; gap: .75rem; margin-bottom: .5rem; }
  .mark {
    width: 44px; height: 44px; border-radius: 12px; flex: none;
    background: linear-gradient(135deg, #4f7cff, #35d0ba);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.35rem; font-weight: 800; color: #071018;
  }
  h1 { font-size: 1.6rem; letter-spacing: .02em; }
  h1 span { color: #35d0ba; }
  .tagline { color: #8fa2c4; font-size: .85rem; margin-bottom: 1.75rem; }
  .badges { display: flex; gap: .5rem; flex-wrap: wrap; margin-bottom: 1.75rem; }
  .badge {
    font-size: .72rem; padding: .3rem .65rem; border-radius: 999px;
    border: 1px solid rgba(120,150,220,0.25); color: #aebdda;
  }
  .badge.ok { border-color: rgba(53,208,186,.4); color: #35d0ba; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; margin-bottom: 1.75rem; }
  .stat {
    background: rgba(255,255,255,0.03); border: 1px solid rgba(120,150,220,0.12);
    border-radius: 10px; padding: .85rem 1rem;
  }
  .stat .k { font-size: .68rem; text-transform: uppercase; letter-spacing: .1em; color: #6f83a8; margin-bottom: .3rem; }
  .stat .v { font-size: .95rem; color: #e8eefb; }
  .links { display: flex; gap: .6rem; flex-wrap: wrap; }
  .links a {
    text-decoration: none; font-size: .8rem; padding: .55rem 1rem;
    border-radius: 8px; color: #dbe4f3;
    border: 1px solid rgba(120,150,220,0.25); transition: all .15s ease;
  }
  .links a:hover { background: rgba(79,124,255,.15); border-color: #4f7cff; }
  .links a.primary { background: linear-gradient(135deg, #4f7cff, #35d0ba); color: #071018; font-weight: 700; border: none; }
  footer { margin-top: 1.75rem; font-size: .7rem; color: #55688d; }
</style>
</head>
<body>
  <main class="card">
    <div class="logo">
      <div class="mark">VL</div>
      <h1>Vault<span>Ledger</span></h1>
    </div>
    <p class="tagline">Secure double-entry ledger &amp; payments engine</p>
    <div class="badges">
      <span class="badge ok">&#9679; operational</span>
      <span class="badge">v${config.app.version}</span>
      <span class="badge">${config.app.env}</span>
      <span class="badge">node ${process.version}</span>
    </div>
    <div class="grid">
      <div class="stat"><div class="k">Uptime</div><div class="v">${stats.uptime}</div></div>
      <div class="stat"><div class="k">Requests served</div><div class="v">${stats.totalRequests.toLocaleString()}</div></div>
      <div class="stat"><div class="k">Memory (heap)</div><div class="v">${stats.memory.heapUsed}</div></div>
      <div class="stat"><div class="k">Errors (5xx)</div><div class="v">${stats.totalErrors}</div></div>
    </div>
    <div class="links">
      <a class="primary" href="/docs">API Documentation</a>
      <a href="/health">Health</a>
      <a href="/metrics">Metrics</a>
    </div>
    <footer>${config.app.name} &mdash; balances derived from immutable ledger entries &middot; atomic transfers &middot; idempotency-safe</footer>
  </main>
</body>
</html>`

    res.status(200).type("html").send(html)
}

module.exports = homeController