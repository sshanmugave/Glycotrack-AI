const express = require('express');
const router = express.Router();

router.use('/auth', require('./auth'));
router.use('/glucose', require('./glucose'));
router.use('/meals', require('./meals'));
router.use('/medications', require('./medications'));
router.use('/activities', require('./activities'));
router.use('/insights', require('./insights'));
router.use('/requests', require('./requests'));
router.use('/appointments', require('./appointments'));
router.use('/notifications', require('./notifications'));
router.use('/notes', require('./notes'));
router.use('/health-notes', require('./healthNotes'));
router.use('/admin', require('./admin'));

module.exports = router;
