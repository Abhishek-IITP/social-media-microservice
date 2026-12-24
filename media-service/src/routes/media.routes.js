const express = require('express');

const multer = require('multer');
const { authenticateRequest } = require('../middleware/Auth-middleware');
const logger = require('../utils/logger');
const { uploadMedia, getAllMedia } = require('../controller/media-controller');

const router = express.Router();

//configure multer

const upload = multer({
    storage: multer.memoryStorage(),
    limits:{
        fileSize: 5* 1024*1024
    }
}).single('file')


router.post('/upload',authenticateRequest,(req,res,next)=>{
    upload(req,res,function(err){
        if(err instanceof multer.MulterError){
            logger.error('Multer error while uploading:', err);
            return res.status(400).json({
                success:false,
                message: 'Multer error while uploading',
                error: err.message,
                stack: err.stack
            })
        }else if(err){
            logger.error('Unknown error occured while uploading:', err);
            return res.status(500).json({
                success:false,
                message: 'Unknown error occured while uploading',
                error: err.message,
                stack: err.stack
            })
        }

        if(!req.file){
             return res.status(404).json({
                success:false,
                message: 'No file found',
            })

        }
        next();
    })
}, uploadMedia)

router.get('/get',authenticateRequest, getAllMedia);


module.exports= router