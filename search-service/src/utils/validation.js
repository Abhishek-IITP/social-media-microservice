const Joi = require('joi');

const validateCreatePost=(data)=>{
    const schema = Joi.object({
        content: Joi.string().trim().min(3).max(5000).required(),
        
        mediaIds: Joi.array().items(Joi.string()).optional(),
        
        tags: Joi.array().items(Joi.string().trim()).optional(),
    })

    return schema.validate(data);
}


module.exports= {validateCreatePost};