
const RefreshToken = require('../models/refresh-token');
const User = require('../models/user.model');
const generateToken = require('../utils/generateToken');
const logger = require('../utils/loggers')
const {validateRegistration, validateLogin} = require('../utils/validation')

//user reg
const registerUser = async(req,res)=>{
    logger.info('Registration endpoint hit...');

    try {
        const {error,value}= validateRegistration(req.body);

        if(error){
            logger.warn('validation error', error.details[0]?.message)
            return res.status(400).json({
                success: false,
                message: error.details[0]?.message
            })

        }

        const {password,bio}= value;
        const username = value.username.toLowerCase();
        const email = value.email.toLowerCase();


        let user = await User.findOne({$or :[{email},{username}]});

        if(user){
            logger.warn('User already exists');
            return res.status(400).json({
                success: false,
                message: 'User already exists' 
            })
        }


        user = new User({username,email,password,bio})
        await user.save();
         logger.success('User registered successfully', {
            userId: user._id,
            method: req.method,
            path: req.originalUrl,
            ip: req.ip,
          });

        
          const {accessToken, refreshToken} = await generateToken(user);
        
        return res.status(201).json({
            success: true,
            message: 'User registered successfully',
            accessToken,
            refreshToken
        });
        
    } catch (err) {
        logger.error('Registration failed', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
        
    }
}


//login

const loginUser= async(req,res)=>{
    logger.info("Login endpoint hit...");

    try {
        
        const {error,value} = validateLogin(req.body)

        if(error){
            logger.error('Validation error', error.details[0]?.message);

            return res.status(400).json({
                success: false,
                message: error.details[0]?.message || "Validation error"
            })
        }

        const {identifier, password} = value;

        const normalizeIdentifier = identifier.trim().toLowerCase();

        const user = await User.findOne({
            $or: [
                {email: normalizeIdentifier},
                {username: normalizeIdentifier}
            ]
        });

        if(!user){
            logger.warn("Invalid User")
            return res.status(400).json({
                success: false,
                message: "Invalid Credentials"
            })
        }

        const isValidPasswoed = await user.comparePassword(password)

        if(!isValidPasswoed){
            logger.warn("Invalid User")
            return res.status(400).json({
                success: false,
                message: "Invalid Credentials"
            })
        }

        const {accessToken, refreshToken} = await generateToken(user);

        res.json({
            success: true,
            accessToken,
            refreshToken,
            userId: user._id
        })

    } catch (err) {
        logger.error('Login  failed', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
        
    }
} 

//refresh token

const refreshTokenController = async(req,res)=>{
    logger.info('RefreshToken endpoint hit...');

    try {

        const {token} = req.body;

        if(!token){
            logger.warn("Token missing")
            return res.status(400).json({
                success: false,
                message: "Refresh Token missing"
            })
        }

        const storedToken = await RefreshToken.findOne({token})

        if(!storedToken){
            logger.warn(`Invalid or expired refresh token`)
            return res.status(401).json({
                success: false,
                message: "Invalid or expired refresh token"
            })
        }
        // Agar token expire ho gaya hai toh DB se hata ke 401 bhej de

        if(storedToken.expiresAt < new Date()){
            await RefreshToken.deleteOne({ _id: storedToken._id });
            logger.warn(`Invalid or expired refresh token`)
            return res.status(401).json({
                success: false,
                message: "Invalid or expired refresh token"
            })
        }

        const user = await User.findById(storedToken.user)

        if(!user){
            logger.warn("User not found")
            return res.status(404).json({
                success: false,
                message: "User not found"
            })
        }

        //delete the old refresh token

        await RefreshToken.deleteOne({_id:storedToken._id})

        const {accessToken: newAccessToken, refreshToken: newRefreshToken} = await generateToken(user);


        res.json({
            success: true,
            accessToken: newAccessToken,
            refreshToken: newRefreshToken
        })
        
    } catch (err) {
         logger.error('RefreshToken  failed', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
    }
}

// logout

const logoutUser = async(req,res)=>{
    logger.info('Logout endpoint hit...')

    try {
        
        const {token} = req.body;

          if(!token){
            logger.warn("Refresh Token missing")
            return res.status(400).json({
                success: false,
                message: "Refresh Token missing"
            })
        }
        const result = await RefreshToken.deleteOne({ token });

        if (result.deletedCount === 0) {
            logger.warn('Refresh token not found in DB during logout');
        } else {
            logger.info('Refresh token deleted for logout');
        }

        res.json({
            success: true,
            message: 'Logged out successfully!'
        })

    } catch (err) {
         logger.error('logout failed', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
    }
}


module.exports = {registerUser,loginUser, refreshTokenController,logoutUser}