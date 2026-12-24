const express= require('express');
const {authenticateRequest} = require('../middleware/Auth-middleware');
const { searchPostController } = require('../controller/search.controller');

const router =express.Router();

router.get('/posts', authenticateRequest, searchPostController)

module.exports = router;