const Joi = require('joi');

const validateRegistration=(data)=>{
    const schema = Joi.object({
        username: Joi.string().trim().min(3).max(50).pattern(/^[^@]+$/).required(),
        email: Joi.string().trim().email().required(),
        password: Joi.string().min(6).max(50).required(),
        bio: Joi.string().trim().empty('').default('Hello world!!!')
    })

    return schema.validate(data);
}

const validateLogin=(data)=>{
    const schema = Joi.object({
        identifier: Joi.string().trim().required().messages({
            'string.empty': 'Username or email is required',
            'any.required': 'Username or email is required'
        }),
        password: Joi.string().required().messages({
            'string.empty': 'Password is required',
            'any.required': 'Password is required'
        })
    })

    return schema.validate(data);
}

module.exports= {validateRegistration, validateLogin};