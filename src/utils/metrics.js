/**
 * In-process request metrics. Intentionally simple — for a single
 * instance this gives uptime, throughput and error visibility
 * without pulling in a full metrics stack.
 */

const startedAt = Date.now()

const state = {
    totalRequests: 0,
    totalErrors: 0,
    statusCounts: {},
    routeCounts: {},
}

function recordRequest(method, route, statusCode) {
    state.totalRequests += 1
    if (statusCode >= 500) state.totalErrors += 1

    const statusBucket = `${Math.floor(statusCode / 100)}xx`
    state.statusCounts[statusBucket] = (state.statusCounts[statusBucket] || 0) + 1

    const key = `${method} ${route}`
    state.routeCounts[key] = (state.routeCounts[key] || 0) + 1
}

function uptimeSeconds() {
    return Math.floor((Date.now() - startedAt) / 1000)
}

function formatUptime() {
    let seconds = uptimeSeconds()
    const days = Math.floor(seconds / 86400)
    seconds %= 86400
    const hours = Math.floor(seconds / 3600)
    seconds %= 3600
    const minutes = Math.floor(seconds / 60)
    seconds %= 60
    return `${days}d ${hours}h ${minutes}m ${seconds}s`
}

function snapshot() {
    const memory = process.memoryUsage()
    return {
        uptime: formatUptime(),
        uptimeSeconds: uptimeSeconds(),
        totalRequests: state.totalRequests,
        totalErrors: state.totalErrors,
        statusCounts: state.statusCounts,
        topRoutes: Object.entries(state.routeCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([route, count]) => ({ route, count })),
        memory: {
            rss: `${(memory.rss / 1024 / 1024).toFixed(1)} MB`,
            heapUsed: `${(memory.heapUsed / 1024 / 1024).toFixed(1)} MB`,
        },
        node: process.version,
        pid: process.pid,
    }
}

module.exports = { recordRequest, snapshot, uptimeSeconds, formatUptime }