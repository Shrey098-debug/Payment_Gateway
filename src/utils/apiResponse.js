/**
 * Uniform success envelope for every API response:
 * { success, message, data, meta? }
 */
function sendResponse(res, statusCode, message, data = undefined, meta = undefined) {
    const body = { success: statusCode < 400, message }
    if (data !== undefined) body.data = data
    if (meta !== undefined) body.meta = meta
    return res.status(statusCode).json(body)
}

module.exports = { sendResponse }