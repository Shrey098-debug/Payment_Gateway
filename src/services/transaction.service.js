const mongoose = require("mongoose")
const transactionModel = require("../models/transaction.model")
const ledgerModel = require("../models/ledger.model")
const ApiError = require("../utils/apiError")
const logger = require("../utils/logger")

/**
 * Executes a double-entry transfer atomically.
 *
 * Everything — including the balance check — runs inside one MongoDB
 * session, so two concurrent transfers from the same account cannot
 * both pass the funds check (no double-spend window).
 *
 * @param {object} params
 * @param {object} params.fromAccount  - hydrated sender account document
 * @param {string} params.toAccountId  - receiver account id
 * @param {number} params.amount       - positive amount
 * @param {string} params.idempotencyKey
 * @param {boolean} [params.skipBalanceCheck] - true only for system mint transactions
 * @returns {Promise<object>} the COMPLETED transaction document
 */
async function executeTransfer({ fromAccount, toAccountId, amount, idempotencyKey, skipBalanceCheck = false }) {
    const session = await mongoose.startSession()
    let transaction

    try {
        session.startTransaction()

        if (!skipBalanceCheck) {
            const balance = await fromAccount.getBalance(session)
            if (balance < amount) {
                throw ApiError.badRequest(
                    `Insufficient balance. Current balance is ${balance}, requested amount is ${amount}`
                )
            }
        }

        transaction = (
            await transactionModel.create(
                [{
                    fromAccount: fromAccount._id,
                    toAccount: toAccountId,
                    amount,
                    idempotencyKey,
                    status: "PENDING",
                }],
                { session }
            )
        )[0]

        await ledgerModel.create(
            [{ account: fromAccount._id, amount, transaction: transaction._id, type: "DEBIT" }],
            { session }
        )

        await ledgerModel.create(
            [{ account: toAccountId, amount, transaction: transaction._id, type: "CREDIT" }],
            { session }
        )

        transaction = await transactionModel.findOneAndUpdate(
            { _id: transaction._id },
            { status: "COMPLETED" },
            { session, new: true }
        )

        await session.commitTransaction()
        return transaction
    } catch (error) {
        await session.abortTransaction().catch(() => {})

        // Concurrent request with the same idempotency key won the race —
        // surface the winner's result instead of a duplicate-key 500.
        if (error.code === 11000 && error.keyPattern?.idempotencyKey) {
            const existing = await transactionModel.findOne({ idempotencyKey })
            if (existing) return existing
        }

        if (error instanceof ApiError) throw error

        logger.error(`Transfer failed (idempotencyKey=${idempotencyKey}): ${error.message}`)
        throw new ApiError(500, "Transaction failed, please retry")
    } finally {
        session.endSession()
    }
}

/**
 * Resolves how an already-seen idempotency key should be answered.
 * Returns null when no prior transaction exists.
 */
async function resolveIdempotentReplay(idempotencyKey) {
    const existing = await transactionModel.findOne({ idempotencyKey })
    if (!existing) return null

    switch (existing.status) {
        case "COMPLETED":
            return { statusCode: 200, message: "Transaction already processed", transaction: existing }
        case "PENDING":
            return { statusCode: 409, message: "Transaction is still processing" }
        case "FAILED":
            return { statusCode: 409, message: "Previous attempt failed, use a new idempotency key to retry" }
        case "REVERSED":
            return { statusCode: 409, message: "Transaction was reversed, use a new idempotency key to retry" }
        default:
            return null
    }
}

module.exports = { executeTransfer, resolveIdempotentReplay }