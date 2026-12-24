const {rateLimit} = require('express-rate-limit');
const logger = require('./loggers');
const {RedisStore} = require('rate-limit-redis')
const Redis = require('ioredis')


const redisClient = new Redis(process.env.REDIS_URL);
redisClient.on('error', (err) => {
  logger.error('Redis connection error', err);
});

const limiter = rateLimit({
    windowMs: 15*60*1000,
    limit: 50,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req,res)=>{
        logger.warn(`Sensitive endpoints rate limit exceeded for IP: ${req.ip}`)
        
        return res.status(429).json({
            success: false,
            message: 'Too many requests, please try again later.'
        });
    },
    store: new RedisStore({
        sendCommand:(...args)=> redisClient.call(...args)
    })

})

module.exports= limiter;