const { Router } = require("express")
const mongoose = require("mongoose")
const { snapshot } = require("../utils/metrics")
const { config } = require("../config")

const router = Router()

const DB_STATES = ["disconnected", "connected", "connecting", "disconnecting"]

/* GET /health — liveness + dependency status */
router.get("/health", (req, res) => {
    const dbState = DB_STATES[mongoose.connection.readyState] || "unknown"
    const healthy = dbState === "connected"

    res.status(healthy ? 200 : 503).json({
        status: healthy ? "ok" : "degraded",
        service: config.app.name,
        version: config.app.version,
        environment: config.app.env,
        uptime: snapshot().uptime,
        checks: {
            database: dbState,
        },
        timestamp: new Date().toISOString(),
    })
})

/* GET /metrics — in-process request statistics */
router.get("/metrics", (req, res) => {
    res.status(200).json({
        service: config.app.name,
        version: config.app.version,
        environment: config.app.env,
        ...snapshot(),
    })
})

module.exports = router