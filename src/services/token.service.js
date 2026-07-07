const jwt = require("jsonwebtoken")
const { config } = require("../config")

/**
 * Access tokens are short-lived and carry `type: "access"`.
 * Refresh tokens are long-lived, signed with a separate secret and
 * carry `type: "refresh"` so one can never be replayed as the other.
 */

function signAccessToken(userId) {
    return jwt.sign({ userId, type: "access" }, config.jwt.secret, {
        expiresIn: config.jwt.accessExpiresIn,
    })
}

function signRefreshToken(userId) {
    return jwt.sign({ userId, type: "refresh" }, config.jwt.refreshSecret, {
        expiresIn: config.jwt.refreshExpiresIn,
    })
}

function issueTokenPair(userId) {
    return {
        accessToken: signAccessToken(userId),
        refreshToken: signRefreshToken(userId),
    }
}

function verifyAccessToken(token) {
    const decoded = jwt.verify(token, config.jwt.secret)
    if (decoded.type && decoded.type !== "access") {
        throw new jwt.JsonWebTokenError("Invalid token type")
    }
    return decoded
}

function verifyRefreshToken(token) {
    const decoded = jwt.verify(token, config.jwt.refreshSecret)
    if (decoded.type !== "refresh") {
        throw new jwt.JsonWebTokenError("Invalid token type")
    }
    return decoded
}

/** Reads the token from the auth cookie or a Bearer header. */
function extractToken(req, cookieName = "accessToken") {
    if (req.cookies && req.cookies[cookieName]) {
        return req.cookies[cookieName]
    }
    const header = req.headers.authorization
    if (header && header.startsWith("Bearer ")) {
        return header.slice(7)
    }
    return null
}

module.exports = {
    issueTokenPair,
    signAccessToken,
    signRefreshToken,
    verifyAccessToken,
    verifyRefreshToken,
    extractToken,
}