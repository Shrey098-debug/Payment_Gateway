const { config } = require("../config")

/**
 * OpenAPI 3.0 specification served at /docs via Swagger UI.
 */

const bearerAuth = [{ bearerAuth: [] }]

const envelope = (dataSchema) => ({
    type: "object",
    properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        ...(dataSchema && { data: dataSchema }),
    },
})

const errorResponse = {
    type: "object",
    properties: {
        success: { type: "boolean", example: false },
        message: { type: "string" },
        details: {},
        requestId: { type: "string" },
    },
}

const openApiSpec = {
    openapi: "3.0.3",
    info: {
        title: `${config.app.name} API`,
        version: config.app.version,
        description:
            `${config.app.name} is a secure double-entry ledger and payments engine. ` +
            "Balances are always derived from immutable ledger entries, transfers are atomic " +
            "(MongoDB transactions) and idempotent (client-supplied idempotency keys).",
        contact: { name: `${config.app.name} Engineering` },
    },
    servers: [{ url: "/", description: "Current server" }],
    tags: [
        { name: "Auth", description: "Registration, login, token lifecycle and profile" },
        { name: "Accounts", description: "Account creation, balances and ledger statements" },
        { name: "Transactions", description: "Atomic double-entry transfers and history" },
        { name: "System", description: "Health and metrics" },
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
                description: "Access token from /api/v1/auth/login (also set as an httpOnly cookie)",
            },
        },
        schemas: {
            User: {
                type: "object",
                properties: {
                    _id: { type: "string" },
                    email: { type: "string", format: "email" },
                    name: { type: "string" },
                },
            },
            Account: {
                type: "object",
                properties: {
                    _id: { type: "string" },
                    user: { type: "string" },
                    status: { type: "string", enum: ["ACTIVE", "FROZEN", "CLOSED"] },
                    currency: { type: "string", example: "INR" },
                    createdAt: { type: "string", format: "date-time" },
                },
            },
            Transaction: {
                type: "object",
                properties: {
                    _id: { type: "string" },
                    fromAccount: { type: "string" },
                    toAccount: { type: "string" },
                    amount: { type: "number" },
                    status: { type: "string", enum: ["PENDING", "COMPLETED", "FAILED", "REVERSED"] },
                    idempotencyKey: { type: "string" },
                    createdAt: { type: "string", format: "date-time" },
                },
            },
            LedgerEntry: {
                type: "object",
                properties: {
                    _id: { type: "string" },
                    account: { type: "string" },
                    amount: { type: "number" },
                    transaction: { type: "string" },
                    type: { type: "string", enum: ["CREDIT", "DEBIT"] },
                    createdAt: { type: "string", format: "date-time" },
                },
            },
            Error: errorResponse,
        },
    },
    paths: {
        "/api/v1/auth/register": {
            post: {
                tags: ["Auth"],
                summary: "Register a new user",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["email", "name", "password"],
                                properties: {
                                    email: { type: "string", format: "email" },
                                    name: { type: "string" },
                                    password: { type: "string", minLength: 6 },
                                },
                            },
                        },
                    },
                },
                responses: {
                    201: { description: "User created, token pair issued", content: { "application/json": { schema: envelope() } } },
                    409: { description: "Email already registered", content: { "application/json": { schema: errorResponse } } },
                    422: { description: "Validation failed", content: { "application/json": { schema: errorResponse } } },
                },
            },
        },
        "/api/v1/auth/login": {
            post: {
                tags: ["Auth"],
                summary: "Log in with email and password",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["email", "password"],
                                properties: {
                                    email: { type: "string", format: "email" },
                                    password: { type: "string" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Token pair issued", content: { "application/json": { schema: envelope() } } },
                    401: { description: "Invalid credentials", content: { "application/json": { schema: errorResponse } } },
                },
            },
        },
        "/api/v1/auth/refresh": {
            post: {
                tags: ["Auth"],
                summary: "Rotate the token pair using a refresh token",
                description: "Reads the refresh token from the httpOnly cookie or the request body. The used refresh token is revoked (rotation).",
                requestBody: {
                    required: false,
                    content: {
                        "application/json": {
                            schema: { type: "object", properties: { refreshToken: { type: "string" } } },
                        },
                    },
                },
                responses: {
                    200: { description: "New token pair issued", content: { "application/json": { schema: envelope() } } },
                    401: { description: "Missing/invalid refresh token", content: { "application/json": { schema: errorResponse } } },
                },
            },
        },
        "/api/v1/auth/logout": {
            post: {
                tags: ["Auth"],
                summary: "Log out (blacklists current tokens)",
                security: bearerAuth,
                responses: { 200: { description: "Logged out", content: { "application/json": { schema: envelope() } } } },
            },
        },
        "/api/v1/auth/me": {
            get: {
                tags: ["Auth"],
                summary: "Current user profile",
                security: bearerAuth,
                responses: {
                    200: { description: "Profile", content: { "application/json": { schema: envelope({ type: "object", properties: { user: { $ref: "#/components/schemas/User" } } }) } } },
                    401: { description: "Unauthorized", content: { "application/json": { schema: errorResponse } } },
                },
            },
        },
        "/api/v1/auth/change-password": {
            post: {
                tags: ["Auth"],
                summary: "Change password (revokes the current session)",
                security: bearerAuth,
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["currentPassword", "newPassword"],
                                properties: {
                                    currentPassword: { type: "string" },
                                    newPassword: { type: "string", minLength: 6 },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Password changed", content: { "application/json": { schema: envelope() } } },
                    401: { description: "Wrong current password", content: { "application/json": { schema: errorResponse } } },
                },
            },
        },
        "/api/v1/accounts": {
            post: {
                tags: ["Accounts"],
                summary: "Create an account for the logged-in user",
                security: bearerAuth,
                responses: { 201: { description: "Account created", content: { "application/json": { schema: envelope({ type: "object", properties: { account: { $ref: "#/components/schemas/Account" } } }) } } } },
            },
            get: {
                tags: ["Accounts"],
                summary: "List the logged-in user's accounts",
                security: bearerAuth,
                responses: { 200: { description: "Accounts", content: { "application/json": { schema: envelope({ type: "object", properties: { accounts: { type: "array", items: { $ref: "#/components/schemas/Account" } } } }) } } } },
            },
        },
        "/api/v1/accounts/{accountId}/balance": {
            get: {
                tags: ["Accounts"],
                summary: "Ledger-derived balance for an account",
                security: bearerAuth,
                parameters: [{ name: "accountId", in: "path", required: true, schema: { type: "string" } }],
                responses: {
                    200: { description: "Balance", content: { "application/json": { schema: envelope() } } },
                    404: { description: "Account not found", content: { "application/json": { schema: errorResponse } } },
                },
            },
        },
        "/api/v1/accounts/{accountId}/ledger": {
            get: {
                tags: ["Accounts"],
                summary: "Paginated ledger statement for an account",
                security: bearerAuth,
                parameters: [
                    { name: "accountId", in: "path", required: true, schema: { type: "string" } },
                    { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                    { name: "limit", in: "query", schema: { type: "integer", default: 20, maximum: 100 } },
                ],
                responses: { 200: { description: "Ledger entries", content: { "application/json": { schema: envelope({ type: "object", properties: { entries: { type: "array", items: { $ref: "#/components/schemas/LedgerEntry" } } } }) } } } },
            },
        },
        "/api/v1/transactions": {
            post: {
                tags: ["Transactions"],
                summary: "Transfer funds between accounts (atomic, idempotent)",
                security: bearerAuth,
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["fromAccount", "toAccount", "amount", "idempotencyKey"],
                                properties: {
                                    fromAccount: { type: "string" },
                                    toAccount: { type: "string" },
                                    amount: { type: "number", exclusiveMinimum: 0 },
                                    idempotencyKey: { type: "string", minLength: 8 },
                                },
                            },
                        },
                    },
                },
                responses: {
                    201: { description: "Transaction completed", content: { "application/json": { schema: envelope({ type: "object", properties: { transaction: { $ref: "#/components/schemas/Transaction" } } }) } } },
                    200: { description: "Idempotent replay of a completed transaction", content: { "application/json": { schema: envelope() } } },
                    400: { description: "Invalid accounts or insufficient balance", content: { "application/json": { schema: errorResponse } } },
                    409: { description: "Idempotency key conflict (pending/failed/reversed)", content: { "application/json": { schema: errorResponse } } },
                },
            },
            get: {
                tags: ["Transactions"],
                summary: "Paginated transaction history with filters",
                security: bearerAuth,
                parameters: [
                    { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                    { name: "limit", in: "query", schema: { type: "integer", default: 20, maximum: 100 } },
                    { name: "status", in: "query", schema: { type: "string", enum: ["PENDING", "COMPLETED", "FAILED", "REVERSED"] } },
                    { name: "accountId", in: "query", schema: { type: "string" } },
                    { name: "from", in: "query", schema: { type: "string", format: "date" } },
                    { name: "to", in: "query", schema: { type: "string", format: "date" } },
                    { name: "minAmount", in: "query", schema: { type: "number" } },
                    { name: "maxAmount", in: "query", schema: { type: "number" } },
                ],
                responses: { 200: { description: "Transaction history", content: { "application/json": { schema: envelope({ type: "object", properties: { transactions: { type: "array", items: { $ref: "#/components/schemas/Transaction" } } } }) } } } },
            },
        },
        "/api/v1/transactions/export/csv": {
            get: {
                tags: ["Transactions"],
                summary: "Export filtered transaction history as CSV",
                security: bearerAuth,
                responses: { 200: { description: "CSV file", content: { "text/csv": { schema: { type: "string" } } } } },
            },
        },
        "/api/v1/transactions/{transactionId}": {
            get: {
                tags: ["Transactions"],
                summary: "Fetch a single transaction",
                security: bearerAuth,
                parameters: [{ name: "transactionId", in: "path", required: true, schema: { type: "string" } }],
                responses: {
                    200: { description: "Transaction", content: { "application/json": { schema: envelope() } } },
                    404: { description: "Not found", content: { "application/json": { schema: errorResponse } } },
                },
            },
        },
        "/api/v1/transactions/system/initial-funds": {
            post: {
                tags: ["Transactions"],
                summary: "Mint initial funds from the system account (system users only)",
                security: bearerAuth,
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["toAccount", "amount", "idempotencyKey"],
                                properties: {
                                    toAccount: { type: "string" },
                                    amount: { type: "number", exclusiveMinimum: 0 },
                                    idempotencyKey: { type: "string", minLength: 8 },
                                },
                            },
                        },
                    },
                },
                responses: {
                    201: { description: "Funds minted", content: { "application/json": { schema: envelope() } } },
                    403: { description: "Not a system user", content: { "application/json": { schema: errorResponse } } },
                },
            },
        },
        "/health": {
            get: {
                tags: ["System"],
                summary: "Health check (liveness + DB status)",
                responses: { 200: { description: "Service healthy" }, 503: { description: "Service degraded" } },
            },
        },
        "/metrics": {
            get: {
                tags: ["System"],
                summary: "In-process request metrics",
                responses: { 200: { description: "Metrics snapshot" } },
            },
        },
    },
}

module.exports = openApiSpec