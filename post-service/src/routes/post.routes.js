const express = require('express');
const { createPost, getAllPost, getPost, deletePost } = require('../controller/post-controller');
const { authenticateRequest } = require('../middleware/Auth-middleware');
const { createRouteRateLimiter } = require('../middleware/rateLimiter');
const redisClient = require('../utils/redis');

const router = express.Router();

const createPostLimiter = createRouteRateLimiter(redisClient, {
    keyPrefix: 'rl_create_post',
    points: 10,
    duration: 60,
});
const getAllPostLimiter = createRouteRateLimiter(redisClient, {
    keyPrefix: 'rl_get_posts',
    points: 100,
    duration: 60,
});
const getPostLimiter = createRouteRateLimiter(redisClient, {
    keyPrefix: 'rl_get_post',
    points: 10,
    duration: 60,
});
const deletePostLimiter = createRouteRateLimiter(redisClient, {
    keyPrefix: 'rl_delete_post',
    points: 50,
    duration: 60,
});

router.post('/create-post',authenticateRequest, createPostLimiter,createPost);
router.get('/get-posts',authenticateRequest, getAllPostLimiter,getAllPost);
router.get('/:id',authenticateRequest, getPostLimiter,getPost);
router.delete('/:id',authenticateRequest, deletePostLimiter,deletePost);

module.exports= router;