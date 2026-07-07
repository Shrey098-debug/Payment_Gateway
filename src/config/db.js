const mongoose = require("mongoose")
const logger = require("../utils/logger")
const { config } = require("./index")

async function connectToDB() {
    mongoose.connection.on("connected", () => {
        logger.info("MongoDB connection established")
    })

    mongoose.connection.on("disconnected", () => {
        logger.warn("MongoDB connection lost")
    })

    mongoose.connection.on("reconnected", () => {
        logger.info("MongoDB reconnected")
    })

    try {
        await mongoose.connect(config.db.uri, {
            serverSelectionTimeoutMS: 10000,
        })
    } catch (err) {
        logger.error(`Failed to connect to MongoDB: ${err.message}`)
        process.exit(1)
    }
}

async function disconnectFromDB() {
    await mongoose.connection.close()
    logger.info("MongoDB connection closed")
}

module.exports = { connectToDB, disconnectFromDB }