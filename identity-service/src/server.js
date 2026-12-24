require('dotenv').config()
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const {RateLimiterRedis} = require('rate-limiter-flexible')
const Redis = require('ioredis')

const dbConnect = require('./utils/db');
const logger = require('./utils/loggers');
const limiter = require('./utils/express.rateLimit');
const regRoutes = require('./routes/identity-routes');
const errorHandler = require('./middleware/errorHandler');

dbConnect();

const redisClient = new Redis(process.env.REDIS_URL);
redisClient.on('error', (err) => {
  logger.error('Redis connection error', err);
});

const app = express();

app.use(express.json());
app.use(helmet());
app.use(cors());

// Request logging middlewar
app.use((req,res,next)=>{
    logger.info(`Received ${req.method} request to ${req.url}`);
    // logger.info(`Request body, ${req.body}`)
     
    if (req.body && Object.keys(req.body).length > 0) {
        // Avoid logging sensitive fields like passwords in production
        const sanitizedBody = { ...req.body };  
        if (sanitizedBody.password) sanitizedBody.password = '[REDACTED]';
        logger.info('Request body', sanitizedBody);
    }

    next();
})


//DDOS Protection

const rateLimiter = new RateLimiterRedis({
    storeClient: redisClient,
    keyPrefix: 'middleware',
    points: 10, //10 req
    duration : 1 // per 1 sec per ip
})

app.use((req,res,next)=>{
    rateLimiter
    .consume(req.ip)
    .then(()=>next())
    .catch(()=>{logger.warn(`Rate limit Exceeded for IP: ${req.ip}`)
    return res.status(429).json({
        success: false,
        message: 'Too many requests'
        })
    });
})


//apply this rateLimiter to our sensitive routes

app.use(['/api/auth/register','/api/auth/login'],limiter)


//routes 

app.use('/api/auth', regRoutes)

// errorHandler

app.use(errorHandler)

const PORT= process.env.PORT || 3001

app.listen(PORT,()=>{
    logger.success(`Identity service running on port ${PORT}`)
    console.log(`Identity service running on port ${PORT}`)
})

//unhandled promise rejection

process.on('unhandledRejection',(reason,promise)=>{
    logger.error('Unhandled Rejection at', promise,"reason", reason)
})
