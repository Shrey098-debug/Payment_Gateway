const crypto = require("crypto")
const logger = require("../utils/logger")
const { recordRequest } = require("../utils/metrics")

/**
 * Attaches a request ID (honouring an inbound X-Request-Id for
 * cross-service correlation), logs the request on completion and
 * feeds the in-process metrics counters.
 */
function requestContext(req, res, next) {
    const requestId = req.headers["x-request-id"] || crypto.randomUUID()
    req.id = requestId
    res.setHeader("X-Request-Id", requestId)

    const start = process.hrtime.bigint()

    res.on("finish", () => {
        const durationMs = Number(process.hrtime.bigint() - start) / 1e6
        const route = req.route ? req.baseUrl + req.route.path : req.originalUrl.split("?")[0]

        recordRequest(req.method, route, res.statusCode)

        const level = res.statusCode >= 500 ? "error" : "http"
        logger[level](
            `${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs.toFixed(1)}ms [${requestId.slice(0, 8)}]`
        )
    })

    next()
}

module.exports = requestContext