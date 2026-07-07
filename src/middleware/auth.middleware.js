const userModel = require("../models/user.model")
const tokenBlackListModel = require("../models/blackList.model")
const tokenService = require("../services/token.service")
const ApiError = require("../utils/apiError")
const asyncHandler = require("../utils/asyncHandler")

/**
 * Resolves the authenticated user from the access token,
 * rejecting missing, blacklisted, expired or malformed tokens.
 */
async function resolveUser(req) {
    const token = tokenService.extractToken(req)

    if (!token) {
        throw ApiError.unauthorized("Unauthorized access, token is missing")
    }

    const isBlacklisted = await tokenBlackListModel.findOne({ token })
    if (isBlacklisted) {
        throw ApiError.unauthorized("Unauthorized access, token is invalid")
    }

    let decoded
    try {
        decoded = tokenService.verifyAccessToken(token)
    } catch (err) {
        throw ApiError.unauthorized("Unauthorized access, token is invalid or expired")
    }

    const user = await userModel.findById(decoded.userId).select("+systemUser")
    if (!user) {
        throw ApiError.unauthorized("Unauthorized access, user no longer exists")
    }

    return { user, token }
}

const authMiddleware = asyncHandler(async (req, res, next) => {
    const { user, token } = await resolveUser(req)
    req.user = user
    req.token = token
    next()
})

const authSystemUserMiddleware = asyncHandler(async (req, res, next) => {
    const { user, token } = await resolveUser(req)

    if (!user.systemUser) {
        throw ApiError.forbidden("Forbidden access, not a system user")
    }

    req.user = user
    req.token = token
    next()
})

module.exports = {
    authMiddleware,
    authSystemUserMiddleware,
}