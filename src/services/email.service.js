const nodemailer = require("nodemailer")
const logger = require("../utils/logger")
const { config } = require("../config")

/**
 * Email delivery is best-effort by design: the transporter is only
 * created when credentials are configured, and every send is
 * fire-and-forget so a mail outage can never fail a money movement
 * or block an API response.
 */

let transporter = null

if (config.email.enabled) {
    transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            type: "OAuth2",
            user: config.email.user,
            clientId: config.email.clientId,
            clientSecret: config.email.clientSecret,
            refreshToken: config.email.refreshToken,
        },
    })

    transporter.verify((error) => {
        if (error) {
            logger.warn(`Email transport verification failed: ${error.message}`)
        } else {
            logger.info("Email transport ready")
        }
    })
} else {
    logger.warn("Email credentials not configured — notifications disabled")
}

async function sendEmail(to, subject, text, html) {
    if (!transporter) {
        logger.debug(`Email skipped (disabled): "${subject}" → ${to}`)
        return
    }

    try {
        const info = await transporter.sendMail({
            from: `"${config.app.name}" <${config.email.user}>`,
            to,
            subject,
            text,
            html,
        })
        logger.info(`Email sent: ${info.messageId}`)
    } catch (error) {
        logger.error(`Error sending email: ${error.message}`)
    }
}

function sendRegistrationEmail(userEmail, name) {
    const subject = `Welcome to ${config.app.name}!`
    const text = `Hello ${name},\n\nThank you for registering at ${config.app.name}. We're excited to have you on board!\n\nBest regards,\nThe ${config.app.name} Team`
    const html = `<p>Hello ${name},</p><p>Thank you for registering at ${config.app.name}. We're excited to have you on board!</p><p>Best regards,<br>The ${config.app.name} Team</p>`

    return sendEmail(userEmail, subject, text, html).catch(() => {})
}

function sendTransactionEmail(userEmail, name, amount, toAccount) {
    const subject = "Transaction Successful"
    const text = `Hello ${name},\n\nYour transaction of ${amount} to account ${toAccount} was successful.\n\nBest regards,\nThe ${config.app.name} Team`
    const html = `<p>Hello ${name},</p><p>Your transaction of <b>${amount}</b> to account <b>${toAccount}</b> was successful.</p><p>Best regards,<br>The ${config.app.name} Team</p>`

    return sendEmail(userEmail, subject, text, html).catch(() => {})
}

function sendTransactionFailureEmail(userEmail, name, amount, toAccount) {
    const subject = "Transaction Failed"
    const text = `Hello ${name},\n\nWe regret to inform you that your transaction of ${amount} to account ${toAccount} has failed. Please try again later.\n\nBest regards,\nThe ${config.app.name} Team`
    const html = `<p>Hello ${name},</p><p>We regret to inform you that your transaction of <b>${amount}</b> to account <b>${toAccount}</b> has failed. Please try again later.</p><p>Best regards,<br>The ${config.app.name} Team</p>`

    return sendEmail(userEmail, subject, text, html).catch(() => {})
}

module.exports = {
    sendRegistrationEmail,
    sendTransactionEmail,
    sendTransactionFailureEmail,
}