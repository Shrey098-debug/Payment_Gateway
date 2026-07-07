const { body, query } = require("express-validator")

const createTransactionValidator = [
    body("fromAccount").isMongoId().withMessage("fromAccount must be a valid account id"),
    body("toAccount")
        .isMongoId()
        .withMessage("toAccount must be a valid account id")
        .custom((value, { req }) => value !== req.body.fromAccount)
        .withMessage("fromAccount and toAccount must be different"),
    body("amount").isFloat({ gt: 0 }).withMessage("Amount must be a positive number").toFloat(),
    body("idempotencyKey")
        .isString()
        .trim()
        .isLength({ min: 8, max: 128 })
        .withMessage("idempotencyKey must be 8-128 characters"),
]

const initialFundsValidator = [
    body("toAccount").isMongoId().withMessage("toAccount must be a valid account id"),
    body("amount").isFloat({ gt: 0 }).withMessage("Amount must be a positive number").toFloat(),
    body("idempotencyKey")
        .isString()
        .trim()
        .isLength({ min: 8, max: 128 })
        .withMessage("idempotencyKey must be 8-128 characters"),
]

const historyValidator = [
    query("page").optional().isInt({ min: 1 }).toInt(),
    query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
    query("status").optional().isIn(["PENDING", "COMPLETED", "FAILED", "REVERSED"]),
    query("accountId").optional().isMongoId(),
    query("from").optional().isISO8601().withMessage("from must be an ISO date"),
    query("to").optional().isISO8601().withMessage("to must be an ISO date"),
    query("minAmount").optional().isFloat({ min: 0 }).toFloat(),
    query("maxAmount").optional().isFloat({ min: 0 }).toFloat(),
]

module.exports = { createTransactionValidator, initialFundsValidator, historyValidator }