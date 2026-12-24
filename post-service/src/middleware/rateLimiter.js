const { RateLimiterRedis } = require('rate-limiter-flexible');
const logger = require('../utils/logger');

const createRouteRateLimiter =(redisClient,{keyPrefix,points,duration})=>{
    const limiter = new RateLimiterRedis({
        storeClient: redisClient,
        keyPrefix, // Must be unique per limiter so Redis keys don't overlap
        points, // Number of allowed requests
        duration // Window in seconds
    })

    return async(req,res,next)=>{
        const key = req.user?.userId || req.ip;

        try {
            await limiter.consume(key);
            next();
        
    } catch (err) {
        logger.warn(`Rate limit exceeded [${keyPrefix}] for key: ${key}`);
        return res.status(429).json({
                success: false,
                message: 'Too many requests, please try again later.',
            });
        
    }
    }
}

module.exports = { createRouteRateLimiter };