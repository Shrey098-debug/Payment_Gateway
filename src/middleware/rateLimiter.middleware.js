const rateLimit = require("express-rate-limit")
const { config } = require("../config")

const standardHandler = (req, res) => {
    res.status(429).json({
        success: false,
        message: "Too many requests, please try again later",
        requestId: req.id,
    })
}

/** Global limiter applied to every /api route. */
const apiLimiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: standardHandler,
})

/** Stricter limiter for credential endpoints (login/register/refresh). */
const authLimiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.authMax,
    standardHeaders: true,
    legacyHeaders: false,
    handler: standardHandler,
})

module.exports = { apiLimiter, authLimiter }