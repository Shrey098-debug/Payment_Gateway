const { body } = require("express-validator")

const registerValidator = [
    body("email").isEmail().withMessage("A valid email is required").normalizeEmail(),
    body("name").trim().isLength({ min: 2, max: 60 }).withMessage("Name must be 2-60 characters").escape(),
    body("password").isLength({ min: 6, max: 128 }).withMessage("Password must be 6-128 characters"),
]

const loginValidator = [
    body("email").isEmail().withMessage("A valid email is required").normalizeEmail(),
    body("password").notEmpty().withMessage("Password is required"),
]

const changePasswordValidator = [
    body("currentPassword").notEmpty().withMessage("Current password is required"),
    body("newPassword")
        .isLength({ min: 6, max: 128 })
        .withMessage("New password must be 6-128 characters")
        .custom((value, { req }) => value !== req.body.currentPassword)
        .withMessage("New password must be different from the current password"),
]

module.exports = { registerValidator, loginValidator, changePasswordValidator }