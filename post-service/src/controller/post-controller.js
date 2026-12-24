const Post = require('../models/post.model');
const logger = require('../utils/logger');
const { publishEvent } = require('../utils/rabbitmq');
const { validateCreatePost } = require('../utils/validation');


async function invalidatePostCache(req, postId) {
    if (postId) {
        await req.redisClient.del(`post:${postId}`);
    }

    const keys = await req.redisClient.keys('posts:*');
    if (keys.length > 0) {
        await req.redisClient.del(keys);
    }
}

const createPost = async (req, res) => {
    logger.info('CreatePost endpoint hit...');
    try {
        // 1. Validate request body
        const { error, value } = validateCreatePost(req.body);
        if (error) {
            logger.warn('Validation error', error.details[0].message);
            return res.status(400).json({
                success: false,
                message: error.details[0].message,
            });
        }

        const { content, mediaIds, tags } = value;

        const newPost = new Post({
            user: req.user.userId,
            content,
            mediaIds: mediaIds || [],
            ...(tags && tags.length > 0 && { tags }), // User ne tags bheje toh wahi, warna schema default
        });

        await newPost.save();

        await publishEvent('post.created',{
            postId:newPost._id.toString(),
            userId:newPost.user.toString(),
            content:newPost.content,
            createdAt: newPost.createdAt
        })

        await invalidatePostCache(req, newPost._id.toString());

        logger.info('Post created successfully', newPost);

        return res.status(201).json({
            success: true,
            message: 'Post created successfully',
            post: newPost,
        });
    } catch (err) {
        logger.error('Error while creating post', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
    }
};



const getAllPost = async(req,res)=>{
    logger.info('getAllPost endpoint hit...');
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const startIndex = (page-1) * limit;
        


        const cacheKey = `posts:${page}:${limit}`;

        const cachedPosts = await req.redisClient.get(cacheKey);

        if(cachedPosts){
            return res.json(JSON.parse(cachedPosts))
        }

        const posts = await Post.find({}).sort({createdAt: -1}).skip(startIndex).limit(limit);

        const totalPosts = await Post.countDocuments();

        const result = {
            posts,
            currentpage: page,
            totalPages: Math.ceil(totalPosts/limit),
            totalPosts
        }

        //save your post in redis cache

        await req.redisClient.setex(cacheKey,300,JSON.stringify(result));

        res.json(result);
        
    } catch (err) {
          logger.error('Error while fetching posts', err);
        return res.status(500).json({
            success: false,
            message: 'Error while fetching posts',
        });
    }
}

const getPost = async(req,res)=>{
    logger.info('get single Post endpoint hit...');
    try {

        const postId = req.params.id;
        const cacheKey = `post:${postId}`;

        const cachedPost = await req.redisClient.get(cacheKey);

        if(cachedPost){
            return res.json(JSON.parse(cachedPost))
        }

        const getPost = await Post.findById(postId);

        if(!getPost){
            return res.status(404).json({
                success:false,
                message:'Post not found'
            })
        }

        await req.redisClient.setex(cacheKey,3600,JSON.stringify(getPost));

        return res.json(getPost);
        
    } catch (err) {
          logger.error('Error while fetching post', err);
        return res.status(500).json({
            success: false,
            message: 'Error while fetching post',
        });
    }
}
const deletePost = async(req,res)=>{
    logger.info('delete Post endpoint hit...');
    try {
        const postId = req.params.id;

        const postToDelete = await Post.findOneAndDelete({_id: postId, user: req.user.userId});
        
        if(!postToDelete){
            return res.status(404).json({
                success:false,
                message:'Post not found or unauthorized'
            })
        }

        await invalidatePostCache(req, postId);

        //publish post delete method 

        await publishEvent('post.deleted',{
            postId: postToDelete._id.toString(),
            userId: req.user.userId,
            mediaIds: postToDelete.mediaIds
        })
        
        await invalidatePostCache(req, postId);
        
        return res.json({
            success: true,
            message: 'Post deleted successfully',
        });
    } catch (err) {
          logger.error('Error while deleting post', err);
        return res.status(500).json({
            success: false,
            message: 'Error while deleting post',
        });
    }
}

module.exports={createPost, getAllPost,getPost,deletePost}