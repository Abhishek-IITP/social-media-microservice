require('dotenv').config()

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const proxy = require('express-http-proxy');

const limiter = require('./utils/express.rateLimit')
const logger = require('./utils/logger');
const errorHandler = require('./middleware/errorhandler');
const { validateToken } = require('./middleware/authMiddleware');


const app= express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(limiter);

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

const proxyOptions= {
    proxyReqPathResolver: (req)=>{
        return req.originalUrl.replace(/^\/v1/, '/api');
    },
    proxyErrorHandler: (err,res,next)=>{
        logger.error(`Proxy error:${err.message}`);
        return res.status(500).json({
            success: false,
            message:'Internal server error',
            error: err.message
        })
    }
}

// setting up proxy for our identity service

app.use(
  '/v1/auth',
  proxy(process.env.IDENTITY_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
      proxyReqOpts.headers['Content-Type'] = 'application/json';
      return proxyReqOpts;
    },
    userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
      logger.info(`Response received from Identity service: ${proxyRes.statusCode}`);
      return proxyResData;
    },
  })
);


// setting up proxy for our Post service


app.use('/v1/posts',validateToken,proxy(process.env.POST_SERVICE_URL,{
  ...proxyOptions,
  proxyReqOptDecorator: (proxyReqOpts, srcReq)=>{
    proxyReqOpts.headers['content-type']='application/json';
    proxyReqOpts.headers['x-user-id'] = srcReq.user.userId;

    return proxyReqOpts
  },
userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
      logger.info(`Response received from Post service: ${proxyRes.statusCode}`);
      return proxyResData;
    },

}))


// setting up proxy for our Media service
app.use('/v1/media', validateToken,proxy(process.env.MEDIA_SERVICE_URL,{
  ...proxyOptions,
  proxyReqOptDecorator: (proxyReqOpts,srcReq)=>{
    const userId = srcReq.user?.userId || srcReq.user?.userdId;
    if (userId) {
        proxyReqOpts.headers['x-user-id'] = String(userId);
      }

    if(!srcReq.headers['content-type']?.startsWith('multipart/form-data')){
      proxyReqOpts.headers['content-type']='application/json';
    }

    return proxyReqOpts;
  },
  userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
      logger.info(`Response received from Media service: ${proxyRes.statusCode}`);
      return proxyResData;
    },
    parseReqBody: false
}))


// setting up proxy for our Search service
app.use('/v1/search',validateToken,proxy(process.env.SEARCH_SERVICE_URL,{
  ...proxyOptions,
  proxyReqOptDecorator: (proxyReqOpts, srcReq)=>{
    proxyReqOpts.headers['content-type']='application/json';
    proxyReqOpts.headers['x-user-id'] = srcReq.user.userId;

    return proxyReqOpts
  },
userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
      logger.info(`Response received from Search service: ${proxyRes.statusCode}`);
      return proxyResData;
    },

}))


app.use(errorHandler)

app.listen(PORT, () => {
  logger.info(`API Gateway running on port ${PORT}`);
  logger.info(`Identity service is running on ${process.env.IDENTITY_SERVICE_URL}`);
  logger.info(`Post service is running on ${process.env.POST_SERVICE_URL}`);
  logger.info(`Media service is running on ${process.env.MEDIA_SERVICE_URL}`);
  logger.info(`Search service is running on ${process.env.SEARCH_SERVICE_URL}`);
  logger.info(`Redis Url ${process.env.REDIS_URL}`);
});