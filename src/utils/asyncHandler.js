/**
 * Wraps an async route handler so rejected promises land in the
 * central error middleware instead of leaking unhandled rejections.
 */
function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next)
    }
}

module.exports = asyncHandler