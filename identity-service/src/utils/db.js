require('dotenv').config();

const mongoose = require('mongoose');
const logger = require('./loggers');

const dbConnect =async()=>{
    try {
        await mongoose.connect(process.env.MONGO_DB_URI);
        logger.success('Connected to mongoDB')
        
    } catch (err) {
        logger.error('Mongo Connection error',err)
        process.exit(1);        
    }
}

module.exports=dbConnect;