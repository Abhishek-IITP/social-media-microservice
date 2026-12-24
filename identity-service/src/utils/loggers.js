const winston = require('winston')

const customLevels = {
  levels: {
    error: 0,
    warn: 1,
    success: 2, // Added custom level
    info: 3,
    debug: 4,
  },
  colors: {
    error: 'red',
    warn: 'yellow',
    success: 'green',
    info: 'blue',
    debug: 'gray',
  },
};

winston.addColors(customLevels.colors);

const logger = winston.createLogger({
    levels: customLevels.levels,
    level: process.env.NODE_ENV ==='prod'?'info':'debug',

    format: winston.format.combine(

        winston.format.timestamp(),
        winston.format.errors({stack: true}),
        winston.format.splat(),
        winston.format.json()

    ),
    defaultMeta: {service: 'identity-services'},
    transports: [
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.simple()
            )
        }),
        new winston.transports.File({filename: 'error.log', level:'error'}),
        new winston.transports.File({filename: 'combined.log'})
    ]
})

module.exports=logger