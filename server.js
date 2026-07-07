const { config, validateConfig } = require("./src/config")
const logger = require("./src/utils/logger")
const { printStartupBanner } = require("./src/utils/banner")
const { connectToDB, disconnectFromDB } = require("./src/config/db")
const app = require("./src/app")

async function bootstrap() {
    const missing = validateConfig()
    if (missing.length > 0) {
        logger.error(`Missing required environment variables: ${missing.join(", ")}`)
        logger.error("Copy .env.example to .env and fill in the values.")
        process.exit(1)
    }

    await connectToDB()

    const server = app.listen(config.app.port, () => {
        printStartupBanner()
        logger.info(`${config.app.name} v${config.app.version} listening on port ${config.app.port} [${config.app.env}]`)
    })

    async function shutdown(signal) {
        logger.warn(`${signal} received — shutting down gracefully`)
        server.close(async () => {
            await disconnectFromDB()
            logger.info("Shutdown complete")
            process.exit(0)
        })
        // Force-exit if connections refuse to drain
        setTimeout(() => process.exit(1), 10000).unref()
    }

    process.on("SIGINT", () => shutdown("SIGINT"))
    process.on("SIGTERM", () => shutdown("SIGTERM"))

    process.on("unhandledRejection", (reason) => {
        logger.error("Unhandled promise rejection", reason)
    })
}

bootstrap()