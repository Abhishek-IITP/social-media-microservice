const Media = require("../models/media");
const { deleteMediaFromCloudinary } = require("../utils/cloudinary");
const logger = require("../utils/logger");

const handlePostDeleted = async(event)=>{
    console.log(event,'Hello world');

    const {postId, mediaIds} = event;
    try {
        const mediaToDelete = await Media.find({_id: {$in: mediaIds}});
        for(const media of mediaToDelete){
            await deleteMediaFromCloudinary(media.publicId);
            await Media.findByIdAndDelete(media._id);

            logger.info(`Media deleted successfully ${media._id} asscoicated with this deleted post ${postId}`)
        }
        logger.info(`Processed deletion of media for the post id ${postId} is successfull`)


        
    } catch (err) {
        logger.error('Error occured while media deletion', err)
    }
    
}

module.exports={handlePostDeleted};