require('dotenv').config();

const express = require('express');
const cors= require('cors');
const helmet = require('helmet');
const postRoutes = require('./routes/post.routes');
const errorHandler= require('./middleware/errorHandler')
const dbConnect = require('./utils/db')
const {RateLimiterRedis} = require('rate-limiter-flexible');

const logger = require('./utils/logger');
const redisClient = require('./utils/redis');
const { connectToRabbitMQ } = require('./utils/rabbitmq');

const app = express();

dbConnect();

const PORT= process.env.PORT || 3002;

app.use(express.json());
app.use(helmet());
app.use(cors());

// Request logging middlewar
app.use((req,res,next)=>{
    logger.info(`Received ${req.method} request to ${req.url}`);
     
    if (req.body && Object.keys(req.body).length > 0) {
        const sanitizedBody = { ...req.body };  
        if (sanitizedBody.password) sanitizedBody.password = '[REDACTED]';
        logger.info('Request body', sanitizedBody);
    }

    next();
})

//Global ip based RL(10 req/sec per IP)

const globalRateLimiter = new RateLimiterRedis({
    storeClient: redisClient,
    keyPrefix: 'rl_post_global',
    points: 10,
    duration: 1,
});

app.use((req, res, next) => {
    globalRateLimiter
        .consume(req.ip)
        .then(() => next())
        .catch(() => {
            logger.warn(`Global rate limit exceeded for IP: ${req.ip}`);
            return res.status(429).json({
                success: false,
                message: 'Too many requests',
            });
        });
});

//route
//need to pass the redis client with the router

app.use('/api/posts',(req,res,next)=>{
    req.redisClient = redisClient;
    next();
}, postRoutes);

app.use(errorHandler);


async function startServer(){
    try {
        await connectToRabbitMQ();
        //server running
        app.listen(PORT,()=>{
            logger.success(`Post service running on port ${PORT}`)
            console.log(`Post service running on port ${PORT}`)
        })
    } catch (err) {
        logger.error('Error while starting server', err)
        process.exit(1);
    }
}
startServer();

//unhandled promise rejection

process.on('unhandledRejection',(reason,promise)=>{
    logger.error('Unhandled Rejection at', promise,"reason", reason)
})
