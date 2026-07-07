/**
 * Lightweight colored console logger with levels and timestamps.
 * Zero dependencies — plain ANSI escape codes.
 */

const COLORS = {
    reset: "\x1b[0m",
    dim: "\x1b[2m",
    red: "\x1b[31m",
    green: "\x1b[32m",
    yellow: "\x1b[33m",
    blue: "\x1b[34m",
    magenta: "\x1b[35m",
    cyan: "\x1b[36m",
}

const LEVELS = {
    info: { label: "INFO ", color: COLORS.green },
    warn: { label: "WARN ", color: COLORS.yellow },
    error: { label: "ERROR", color: COLORS.red },
    debug: { label: "DEBUG", color: COLORS.magenta },
    http: { label: "HTTP ", color: COLORS.cyan },
}

const useColor = process.stdout.isTTY && process.env.NO_COLOR === undefined

function paint(color, text) {
    return useColor ? `${color}${text}${COLORS.reset}` : text
}

function log(level, message, meta) {
    const { label, color } = LEVELS[level]
    const timestamp = new Date().toISOString()
    const line = `${paint(COLORS.dim, timestamp)} ${paint(color, label)} ${message}`

    const stream = level === "error" ? console.error : console.log
    if (meta !== undefined) {
        stream(line, meta)
    } else {
        stream(line)
    }
}

const logger = {
    info: (msg, meta) => log("info", msg, meta),
    warn: (msg, meta) => log("warn", msg, meta),
    error: (msg, meta) => log("error", msg, meta),
    http: (msg, meta) => log("http", msg, meta),
    debug: (msg, meta) => {
        if (process.env.NODE_ENV !== "production") log("debug", msg, meta)
    },
    colors: COLORS,
    paint,
}

module.exports = logger