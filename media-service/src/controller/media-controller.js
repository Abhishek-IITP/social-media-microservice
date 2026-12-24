const Media = require("../models/media");
const { uploadMediaToCloudinary } = require("../utils/cloudinary");
const logger = require("../utils/logger");

const uploadMedia = async (req, res) => {
  logger.info("Starting media upload");

  try {
    console.log(req.file, 'Hello world')
    if (!req.file) {
      logger.error("No file found. Please add a file and try again!");
      return res.status(400).json({
        success: false,
        message: "No file found",
      });
    }

    const{originalname, mimetype} = req.file;
    const userId = req.user.userId;

    logger.info(`File detail: name =${originalname} , type=${mimetype}`)
    logger.info('Uploading to cloudinary starting...');

    const result = await uploadMediaToCloudinary(req.file);

    logger.info(`cloudinary upload successfull. Public Id: ${result.public_id}`)

    const newMedia = new Media({
        publicId: result.public_id,
        originalName: originalname, 
        mimeType: mimetype,
        url: result.secure_url,
        userId
    })

    await newMedia.save();

    res.status(201).json({
        success: true,
        mediaId: newMedia._id,
        url: newMedia.url,
        message: 'Media uploaded successfully'
    })


  } catch (err) {
    logger.error("Error while uploading file", err);
    return res.status(500).json({
      success: false,
      message: "Error while uploading file",
    });
  }
};

const getAllMedia = async(req,res)=>{

  try {

    const result = await Media.find();
    res.json({result})
    
  } catch (err) {
    logger.error("Error while fetching file", err);
    return res.status(500).json({
      success: false,
      message: "Error while uploading file",
    });
  }
}


module.exports={uploadMedia, getAllMedia}