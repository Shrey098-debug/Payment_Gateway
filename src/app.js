const express = require("express")
const helmet = require("helmet")
const cors = require("cors")
const compression = require("compression")
const cookieParser = require("cookie-parser")
const swaggerUi = require("swagger-ui-express")

const { config } = require("./config")
const openApiSpec = require("./docs/openapi")
const requestContext = require("./middleware/requestContext.middleware")
const { apiLimiter } = require("./middleware/rateLimiter.middleware")
const { notFoundHandler, errorHandler } = require("./middleware/error.middleware")

const homeController = require("./controllers/home.controller")
const systemRouter = require("./routes/system.routes")
const authRouter = require("./routes/auth.routes")
const accountRouter = require("./routes/account.routes")
const transactionRouter = require("./routes/transaction.routes")

const app = express()

app.disable("x-powered-by")
app.set("trust proxy", 1)

/**
 * Global middleware — order matters:
 * security headers → CORS → compression → parsers → request context
 */
app.use(helmet())
app.use(cors(config.cors))
app.use(compression())
app.use(express.json({ limit: "16kb" }))
app.use(express.urlencoded({ extended: true, limit: "16kb" }))
app.use(cookieParser())
app.use(requestContext)

/**
 * Landing page, docs and monitoring
 */
app.get("/", homeController)
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec, {
    customSiteTitle: `${config.app.name} API Docs`,
}))
app.use("/", systemRouter)

/**
 * Versioned API routes (rate-limited)
 */
app.use("/api", apiLimiter)
app.use("/api/v1/auth", authRouter)
app.use("/api/v1/accounts", accountRouter)
app.use("/api/v1/transactions", transactionRouter)

/**
 * 404 + centralized error handling — always last
 */
app.use(notFoundHandler)
app.use(errorHandler)

module.exports = app