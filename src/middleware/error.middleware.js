const logger = require("../utils/logger")
const ApiError = require("../utils/apiError")
const { config } = require("../config")

function notFoundHandler(req, res, next) {
    next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`))
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
    let statusCode = err.statusCode || 500
    let message = err.message || "Internal server error"
    let details = err.details

    // Mongoose validation errors → 422 with field details
    if (err.name === "ValidationError" && err.errors) {
        statusCode = 422
        message = "Validation failed"
        details = Object.values(err.errors).map((e) => e.message)
    }

    // Malformed ObjectId → 400 instead of a 500 stack trace
    if (err.name === "CastError") {
        statusCode = 400
        message = `Invalid value for '${err.path}'`
    }

    // Duplicate unique key
    if (err.code === 11000) {
        statusCode = 409
        message = "Duplicate value for a unique field"
        details = err.keyValue
    }

    if (statusCode >= 500) {
        logger.error(`[${req.id || "-"}] ${err.stack || err.message}`)
        // Never leak internals to the client in production
        if (config.app.env === "production") {
            message = "Internal server error"
            details = undefined
        }
    }

    res.status(statusCode).json({
        success: false,
        message,
        ...(details !== undefined && { details }),
        requestId: req.id,
    })
}

module.exports = { notFoundHandler, errorHandler }