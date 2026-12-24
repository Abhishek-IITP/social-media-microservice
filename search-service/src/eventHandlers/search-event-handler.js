const Search = require("../models/search");
const logger = require("../utils/logger");
const redisClient = require("../utils/redis");


async function invalidateSearchCache() {
    const keys = await redisClient.keys('search:*');
    if (keys.length > 0) {
        await redisClient.del(...keys);
        logger.info(`Invalidated ${keys.length} search cache keys`);
    }
}

async function handlePostCreated(event){
    try {

        const newSearchPost = new Search({
            postId: event.postId,
            userId: event.userId,
            content: event.content ,
            createdAt: event.createdAt

        })

        await newSearchPost.save();
        await invalidateSearchCache();

        logger.info(`Search post created: ${event.postId}, ${newSearchPost._id.toString()}`)
        
    } catch (err) {
        logger.error('Error while handlin post creation event', err)
    }
}

async function handlePostDeleted (event){

    try {

        const postToDelete = await Search.findOneAndDelete({ postId: event.postId });

        if (!postToDelete) {
            logger.warn(`Search post not found for deletion: ${event.postId}`);
            return;
        }

        await invalidateSearchCache(); 

        logger.info(`Search post deleted: ${event.postId}`);
        
    } catch (err) {
        logger.error('Error while handlin post creation event', err)
    }

}


module.exports ={handlePostCreated,handlePostDeleted }