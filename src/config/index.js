/**
 * Centralized application configuration.
 * Every environment variable is read exactly once, here.
 */
require("dotenv").config()

const pkg = require("../../package.json")

const config = {
    app: {
        name: "VaultLedger",
        version: pkg.version,
        env: process.env.NODE_ENV || "development",
        port: parseInt(process.env.PORT, 10) || 3000,
    },

    db: {
        uri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/vaultledger",
    },

    jwt: {
        secret: process.env.JWT_SECRET,
        accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
        refreshSecret: process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
        refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
    },

    cookies: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
    },

    cors: {
        origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",") : true,
        credentials: true,
    },

    rateLimit: {
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
        max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 300,
        authMax: parseInt(process.env.RATE_LIMIT_AUTH_MAX, 10) || 20,
    },

    email: {
        user: process.env.EMAIL_USER,
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        refreshToken: process.env.REFRESH_TOKEN,
        get enabled() {
            return Boolean(this.user && this.clientId && this.clientSecret && this.refreshToken)
        },
    },
}

function validateConfig() {
    const missing = []
    if (!config.jwt.secret) missing.push("JWT_SECRET")
    if (!process.env.MONGO_URI) missing.push("MONGO_URI")

    return missing
}

module.exports = { config, validateConfig }