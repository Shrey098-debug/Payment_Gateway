const accountModel = require("../models/account.model")
const transactionModel = require("../models/transaction.model")
const emailService = require("../services/email.service")
const transactionService = require("../services/transaction.service")
const ApiError = require("../utils/apiError")
const { sendResponse } = require("../utils/apiResponse")

/**
 * POST /api/v1/transactions
 * Transfer funds between two accounts (double-entry, atomic).
 */
async function createTransaction(req, res) {
    const { fromAccount, toAccount, amount, idempotencyKey } = req.body

    const replay = await transactionService.resolveIdempotentReplay(idempotencyKey)
    if (replay) {
        return sendResponse(res, replay.statusCode, replay.message, replay.transaction && { transaction: replay.transaction })
    }

    // Sender account must belong to the authenticated user
    const fromUserAccount = await accountModel.findOne({ _id: fromAccount, user: req.user._id })
    const toUserAccount = await accountModel.findById(toAccount)

    if (!fromUserAccount || !toUserAccount) {
        throw ApiError.badRequest("Invalid fromAccount or toAccount")
    }

    if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
        throw ApiError.badRequest("Both fromAccount and toAccount must be ACTIVE to process a transaction")
    }

    const transaction = await transactionService.executeTransfer({
        fromAccount: fromUserAccount,
        toAccountId: toUserAccount._id,
        amount,
        idempotencyKey,
    })

    // Fire-and-forget — notification must never block the money movement
    emailService.sendTransactionEmail(req.user.email, req.user.name, amount, toAccount)

    return sendResponse(res, 201, "Transaction completed successfully", { transaction })
}

/**
 * POST /api/v1/transactions/system/initial-funds
 * Mints funds from the system account (system users only).
 */
async function createInitialFundsTransaction(req, res) {
    const { toAccount, amount, idempotencyKey } = req.body

    const replay = await transactionService.resolveIdempotentReplay(idempotencyKey)
    if (replay) {
        return sendResponse(res, replay.statusCode, replay.message, replay.transaction && { transaction: replay.transaction })
    }

    const toUserAccount = await accountModel.findById(toAccount)
    if (!toUserAccount) {
        throw ApiError.badRequest("Invalid toAccount")
    }

    const systemAccount = await accountModel.findOne({ user: req.user._id })
    if (!systemAccount) {
        throw ApiError.badRequest("System user account not found")
    }

    const transaction = await transactionService.executeTransfer({
        fromAccount: systemAccount,
        toAccountId: toUserAccount._id,
        amount,
        idempotencyKey,
        skipBalanceCheck: true, // the system account mints money by design
    })

    return sendResponse(res, 201, "Initial funds transaction completed successfully", { transaction })
}

/** Builds the Mongo filter for history/export from validated query params. */
async function buildHistoryFilter(req) {
    const { status, accountId, from, to, minAmount, maxAmount } = req.query

    const userAccounts = await accountModel.find({ user: req.user._id }).select("_id")
    let accountIds = userAccounts.map((a) => a._id)

    if (accountId) {
        const owned = accountIds.some((id) => id.toString() === accountId)
        if (!owned) throw ApiError.forbidden("Account does not belong to you")
        accountIds = [accountId]
    }

    const filter = {
        $or: [{ fromAccount: { $in: accountIds } }, { toAccount: { $in: accountIds } }],
    }

    if (status) filter.status = status
    if (from || to) {
        filter.createdAt = {}
        if (from) filter.createdAt.$gte = new Date(from)
        if (to) filter.createdAt.$lte = new Date(to)
    }
    if (minAmount !== undefined || maxAmount !== undefined) {
        filter.amount = {}
        if (minAmount !== undefined) filter.amount.$gte = minAmount
        if (maxAmount !== undefined) filter.amount.$lte = maxAmount
    }

    return filter
}

/**
 * GET /api/v1/transactions
 * Paginated transaction history with status/account/date/amount filters.
 */
async function getTransactionHistory(req, res) {
    const page = req.query.page || 1
    const limit = req.query.limit || 20

    const filter = await buildHistoryFilter(req)

    const [transactions, total] = await Promise.all([
        transactionModel
            .find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        transactionModel.countDocuments(filter),
    ])

    return sendResponse(res, 200, "Transaction history fetched successfully", { transactions }, {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
    })
}

/**
 * GET /api/v1/transactions/export/csv
 * Streams the filtered transaction history as a CSV download.
 */
async function exportTransactionsCsv(req, res) {
    const filter = await buildHistoryFilter(req)

    const transactions = await transactionModel.find(filter).sort({ createdAt: -1 }).limit(10000).lean()

    const header = "transactionId,fromAccount,toAccount,amount,status,createdAt"
    const rows = transactions.map((t) =>
        [t._id, t.fromAccount, t.toAccount, t.amount, t.status, new Date(t.createdAt).toISOString()].join(",")
    )
    const csv = [header, ...rows].join("\n")

    res.setHeader("Content-Type", "text/csv")
    res.setHeader("Content-Disposition", `attachment; filename="transactions-${Date.now()}.csv"`)
    return res.status(200).send(csv)
}

/**
 * GET /api/v1/transactions/:transactionId
 * Fetch a single transaction (must involve one of the user's accounts).
 */
async function getTransactionById(req, res) {
    const { transactionId } = req.params

    const userAccounts = await accountModel.find({ user: req.user._id }).select("_id")
    const accountIds = userAccounts.map((a) => a._id)

    const transaction = await transactionModel.findOne({
        _id: transactionId,
        $or: [{ fromAccount: { $in: accountIds } }, { toAccount: { $in: accountIds } }],
    })

    if (!transaction) {
        throw ApiError.notFound("Transaction not found")
    }

    return sendResponse(res, 200, "Transaction fetched successfully", { transaction })
}

module.exports = {
    createTransaction,
    createInitialFundsTransaction,
    getTransactionHistory,
    getTransactionById,
    exportTransactionsCsv,
}