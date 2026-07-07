const logger = require("./logger")
const { config } = require("../config")

const ASCII_LOGO = String.raw`
 __     __          _ _   _              _
 \ \   / /_ _ _   _| | |_| |    ___  __| | __ _  ___ _ __
  \ \ / / _' | | | | | __| |   / _ \/ _' |/ _' |/ _ \ '__|
   \ V / (_| | |_| | | |_| |__|  __/ (_| | (_| |  __/ |
    \_/ \__,_|\__,_|_|\__|_____\___|\__,_|\__, |\___|_|
                                          |___/
`

function printStartupBanner() {
    const { cyan, green, yellow, dim } = logger.colors
    const env = config.app.env

    console.log(logger.paint(cyan, ASCII_LOGO))
    console.log(`  ${logger.paint(dim, "version")}      ${logger.paint(green, `v${config.app.version}`)}`)
    console.log(`  ${logger.paint(dim, "environment")}  ${logger.paint(env === "production" ? green : yellow, env)}`)
    console.log(`  ${logger.paint(dim, "port")}         ${config.app.port}`)
    console.log(`  ${logger.paint(dim, "docs")}         http://localhost:${config.app.port}/docs`)
    console.log(`  ${logger.paint(dim, "health")}       http://localhost:${config.app.port}/health`)
    console.log()
}

module.exports = { printStartupBanner, ASCII_LOGO }