const express = require("express")
const { authMiddleware } = require("../middleware/auth.middleware")
const accountController = require("../controllers/account.controller")
const validate = require("../middleware/validate.middleware")
const asyncHandler = require("../utils/asyncHandler")
const { accountIdValidator } = require("../validators/account.validators")

const router = express.Router()

/* POST /api/v1/accounts — create an account for the logged-in user */
router.post("/", authMiddleware, asyncHandler(accountController.createAccountController))

/* GET /api/v1/accounts — list the logged-in user's accounts */
router.get("/", authMiddleware, asyncHandler(accountController.getUserAccountsController))

/* GET /api/v1/accounts/:accountId/balance — ledger-derived balance */
router.get(
    "/:accountId/balance",
    authMiddleware,
    validate(accountIdValidator),
    asyncHandler(accountController.getAccountBalanceController)
)

/* GET /api/v1/accounts/:accountId/ledger — paginated statement */
router.get(
    "/:accountId/ledger",
    authMiddleware,
    validate(accountIdValidator),
    asyncHandler(accountController.getAccountLedgerController)
)

module.exports = router