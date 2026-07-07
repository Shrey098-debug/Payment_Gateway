const { validationResult } = require("express-validator")
const ApiError = require("../utils/apiError")

/**
 * Runs an array of express-validator chains and rejects the
 * request with a 422 listing every failed field.
 */
function validate(validations) {
    return async (req, res, next) => {
        await Promise.all(validations.map((v) => v.run(req)))

        const errors = validationResult(req)
        if (errors.isEmpty()) {
            return next()
        }

        const details = errors.array().map((e) => ({ field: e.path, message: e.msg }))
        next(ApiError.unprocessable("Validation failed", details))
    }
}

module.exports = validate