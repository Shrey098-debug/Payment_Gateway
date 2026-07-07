const accountModel = require("../models/account.model")
const ledgerModel = require("../models/ledger.model")
const ApiError = require("../utils/apiError")
const { sendResponse } = require("../utils/apiResponse")

/**
 * POST /api/v1/accounts
 */
async function createAccountController(req, res) {
    const account = await accountModel.create({ user: req.user._id })
    return sendResponse(res, 201, "Account created successfully", { account })
}

/**
 * GET /api/v1/accounts
 */
async function getUserAccountsController(req, res) {
    const accounts = await accountModel.find({ user: req.user._id })
    return sendResponse(res, 200, "Accounts fetched successfully", { accounts })
}

/** Fetches an account and asserts ownership by the requester. */
async function findOwnedAccount(accountId, userId) {
    const account = await accountModel.findOne({ _id: accountId, user: userId })
    if (!account) {
        throw ApiError.notFound("Account not found")
    }
    return account
}

/**
 * GET /api/v1/accounts/:accountId/balance
 */
async function getAccountBalanceController(req, res) {
    const account = await findOwnedAccount(req.params.accountId, req.user._id)
    const balance = await account.getBalance()

    return sendResponse(res, 200, "Balance fetched successfully", {
        accountId: account._id,
        currency: account.currency,
        balance,
    })
}

/**
 * GET /api/v1/accounts/:accountId/ledger
 * Paginated ledger statement (immutable entries, newest first).
 */
async function getAccountLedgerController(req, res) {
    const account = await findOwnedAccount(req.params.accountId, req.user._id)

    const page = parseInt(req.query.page, 10) || 1
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100)

    const [entries, total] = await Promise.all([
        ledgerModel
            .find({ account: account._id })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        ledgerModel.countDocuments({ account: account._id }),
    ])

    return sendResponse(res, 200, "Ledger entries fetched successfully", { entries }, {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
    })
}

module.exports = {
    createAccountController,
    getUserAccountsController,
    getAccountBalanceController,
    getAccountLedgerController,
}