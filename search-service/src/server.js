require('dotenv').config();

const express = require('express');
const redisClient = require('./utils/redis');
const cors= require('cors');
const helmet = require('helmet');
const errorHandler= require('./middleware/errorHandler')
const logger = require('./utils/logger');
const { connectToRabbitMQ ,consumeEvent} = require('./utils/rabbitmq');
const searchRoutes = require('./routes/search.routes')

const dbConnect = require('./utils/db');
const { handlePostCreated, handlePostDeleted } = require('./eventHandlers/search-event-handler');
dbConnect();

const PORT = process.env.PORT || 3004
const app = express();

app.use(express.json());
app.use(helmet());
app.use(cors());


app.use('/api/search',(req,res,next)=>{
    req.redisClient = redisClient;
    next();
},searchRoutes)

app.use(errorHandler);

async function startServer(){
    try {
        await connectToRabbitMQ();

        //consume the events
        await consumeEvent('post.created',handlePostCreated);
        await consumeEvent('post.deleted',handlePostDeleted);
        //server running
        app.listen(PORT,()=>{
            logger.success(`Post service running on port ${PORT}`)
            console.log(`Post service running on port ${PORT}`)
        })
    } catch (err) {
        logger.error('Error while starting search server', err)
        process.exit(1);
    }
}
startServer();
