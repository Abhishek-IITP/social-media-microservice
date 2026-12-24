const logger = require('../utils/logger')
const Search = require('../models/search')

const searchPostController = async(req ,res)=>{
    logger.info('Search endpoint hit!!')

    try {
        const {query} = req.query;

        if (!query || !query.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Search query is required',
            });
        }

        const normalizedQuery  = query.trim().toLowerCase();
        const cacheKey = `search:${normalizedQuery }`;

        const cachedResults = await req.redisClient.get(cacheKey);

        if (cachedResults) {
            logger.info(`Cache hit for search query: ${normalizedQuery}`);
            return res.json(JSON.parse(cachedResults));
        }

        
        const results = await Search.find({
            $text: {$search: normalizedQuery }},
            {score: {$meta: 'textScore'}})
            .sort({score: {$meta: 'textScore'}}).limit(10);

            await req.redisClient.setex(cacheKey, 180, JSON.stringify(results));

    return res.json(results);

    } catch (err) {
        logger.error("Error while searching  post", err);
    return res.status(500).json({
      success: false,
      message: "Error while searching file",
    });
    }
}

module.exports = {searchPostController}

