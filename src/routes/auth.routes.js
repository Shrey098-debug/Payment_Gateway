const express = require("express")
const authController = require("../controllers/auth.controller")
const { authMiddleware } = require("../middleware/auth.middleware")
const { authLimiter } = require("../middleware/rateLimiter.middleware")
const validate = require("../middleware/validate.middleware")
const asyncHandler = require("../utils/asyncHandler")
const {
    registerValidator,
    loginValidator,
    changePasswordValidator,
} = require("../validators/auth.validators")

const router = express.Router()

/* POST /api/v1/auth/register */
router.post("/register", authLimiter, validate(registerValidator), asyncHandler(authController.userRegisterController))

/* POST /api/v1/auth/login */
router.post("/login", authLimiter, validate(loginValidator), asyncHandler(authController.userLoginController))

/* POST /api/v1/auth/refresh — rotate the token pair */
router.post("/refresh", authLimiter, asyncHandler(authController.refreshTokenController))

/* POST /api/v1/auth/logout */
router.post("/logout", asyncHandler(authController.userLogoutController))

/* GET /api/v1/auth/me — current user profile */
router.get("/me", authMiddleware, asyncHandler(authController.getProfileController))

/* POST /api/v1/auth/change-password */
router.post(
    "/change-password",
    authMiddleware,
    validate(changePasswordValidator),
    asyncHandler(authController.changePasswordController)
)

module.exports = router