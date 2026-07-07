const { Router } = require("express")
const { authMiddleware, authSystemUserMiddleware } = require("../middleware/auth.middleware")
const transactionController = require("../controllers/transaction.controller")
const validate = require("../middleware/validate.middleware")
const asyncHandler = require("../utils/asyncHandler")
const { param } = require("express-validator")
const {
    createTransactionValidator,
    initialFundsValidator,
    historyValidator,
} = require("../validators/transaction.validators")

const transactionRoutes = Router()

/* POST /api/v1/transactions — transfer funds between accounts */
transactionRoutes.post(
    "/",
    authMiddleware,
    validate(createTransactionValidator),
    asyncHandler(transactionController.createTransaction)
)

/* GET /api/v1/transactions — paginated, filterable history */
transactionRoutes.get(
    "/",
    authMiddleware,
    validate(historyValidator),
    asyncHandler(transactionController.getTransactionHistory)
)

/* GET /api/v1/transactions/export/csv — download history as CSV */
transactionRoutes.get(
    "/export/csv",
    authMiddleware,
    validate(historyValidator),
    asyncHandler(transactionController.exportTransactionsCsv)
)

/* POST /api/v1/transactions/system/initial-funds — mint funds (system users) */
transactionRoutes.post(
    "/system/initial-funds",
    authSystemUserMiddleware,
    validate(initialFundsValidator),
    asyncHandler(transactionController.createInitialFundsTransaction)
)

/* GET /api/v1/transactions/:transactionId — single transaction */
transactionRoutes.get(
    "/:transactionId",
    authMiddleware,
    validate([param("transactionId").isMongoId().withMessage("transactionId must be a valid id")]),
    asyncHandler(transactionController.getTransactionById)
)

module.exports = transactionRoutes