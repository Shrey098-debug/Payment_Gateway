const userModel = require("../models/user.model")
const tokenBlackListModel = require("../models/blackList.model")
const tokenService = require("../services/token.service")
const emailService = require("../services/email.service")
const ApiError = require("../utils/apiError")
const { sendResponse } = require("../utils/apiResponse")
const { config } = require("../config")

const ACCESS_COOKIE_MAX_AGE = 1000 * 60 * 15 // 15 minutes
const REFRESH_COOKIE_MAX_AGE = 1000 * 60 * 60 * 24 * 7 // 7 days

function setAuthCookies(res, { accessToken, refreshToken }) {
    res.cookie("accessToken", accessToken, { ...config.cookies, maxAge: ACCESS_COOKIE_MAX_AGE })
    res.cookie("refreshToken", refreshToken, {
        ...config.cookies,
        maxAge: REFRESH_COOKIE_MAX_AGE,
        path: "/api/v1/auth/refresh",
    })
}

function publicUser(user) {
    return { _id: user._id, email: user.email, name: user.name }
}

/**
 * POST /api/v1/auth/register
 */
async function userRegisterController(req, res) {
    const { email, password, name } = req.body

    const isExists = await userModel.findOne({ email })
    if (isExists) {
        throw ApiError.conflict("User already exists with this email")
    }

    const user = await userModel.create({ email, password, name })

    const tokens = tokenService.issueTokenPair(user._id)
    setAuthCookies(res, tokens)

    // Fire-and-forget: email delivery must never block or fail the signup
    emailService.sendRegistrationEmail(user.email, user.name)

    return sendResponse(res, 201, "User registered successfully", {
        user: publicUser(user),
        ...tokens,
    })
}

/**
 * POST /api/v1/auth/login
 */
async function userLoginController(req, res) {
    const { email, password } = req.body

    const user = await userModel.findOne({ email }).select("+password")
    if (!user || !(await user.comparePassword(password))) {
        throw ApiError.unauthorized("Email or password is invalid")
    }

    const tokens = tokenService.issueTokenPair(user._id)
    setAuthCookies(res, tokens)

    return sendResponse(res, 200, "Logged in successfully", {
        user: publicUser(user),
        ...tokens,
    })
}

/**
 * POST /api/v1/auth/refresh
 * Rotates the token pair from a valid, non-blacklisted refresh token.
 */
async function refreshTokenController(req, res) {
    const refreshToken =
        req.cookies.refreshToken || req.body.refreshToken || tokenService.extractToken(req, "refreshToken")

    if (!refreshToken) {
        throw ApiError.unauthorized("Refresh token is missing")
    }

    const isBlacklisted = await tokenBlackListModel.findOne({ token: refreshToken })
    if (isBlacklisted) {
        throw ApiError.unauthorized("Refresh token is invalid")
    }

    let decoded
    try {
        decoded = tokenService.verifyRefreshToken(refreshToken)
    } catch (err) {
        throw ApiError.unauthorized("Refresh token is invalid or expired")
    }

    const user = await userModel.findById(decoded.userId)
    if (!user) {
        throw ApiError.unauthorized("User no longer exists")
    }

    // Rotation: the used refresh token can never be replayed
    await tokenBlackListModel.create({ token: refreshToken })

    const tokens = tokenService.issueTokenPair(user._id)
    setAuthCookies(res, tokens)

    return sendResponse(res, 200, "Token refreshed successfully", tokens)
}

/**
 * POST /api/v1/auth/logout
 * Blacklists the current access token and clears cookies.
 */
async function userLogoutController(req, res) {
    const accessToken = tokenService.extractToken(req)
    const refreshToken = req.cookies.refreshToken

    const tokensToRevoke = [accessToken, refreshToken].filter(Boolean)
    if (tokensToRevoke.length > 0) {
        await tokenBlackListModel.insertMany(
            tokensToRevoke.map((token) => ({ token })),
            { ordered: false }
        ).catch(() => { /* already blacklisted — logout stays idempotent */ })
    }

    res.clearCookie("accessToken")
    res.clearCookie("refreshToken", { path: "/api/v1/auth/refresh" })

    return sendResponse(res, 200, "User logged out successfully")
}

/**
 * GET /api/v1/auth/me
 */
async function getProfileController(req, res) {
    return sendResponse(res, 200, "Profile fetched successfully", {
        user: publicUser(req.user),
        memberSince: req.user.createdAt,
    })
}

/**
 * POST /api/v1/auth/change-password
 * Revokes the current session token so old JWTs die with the old password.
 */
async function changePasswordController(req, res) {
    const { currentPassword, newPassword } = req.body

    const user = await userModel.findById(req.user._id).select("+password")

    const isValid = await user.comparePassword(currentPassword)
    if (!isValid) {
        throw ApiError.unauthorized("Current password is incorrect")
    }

    user.password = newPassword
    await user.save()

    if (req.token) {
        await tokenBlackListModel.create({ token: req.token }).catch(() => {})
    }
    res.clearCookie("accessToken")

    return sendResponse(res, 200, "Password changed successfully, please log in again")
}

module.exports = {
    userRegisterController,
    userLoginController,
    refreshTokenController,
    userLogoutController,
    getProfileController,
    changePasswordController,
}