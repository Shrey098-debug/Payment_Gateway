const { param } = require("express-validator")

const accountIdValidator = [
    param("accountId").isMongoId().withMessage("accountId must be a valid account id"),
]

module.exports = { accountIdValidator }