const express = require('express');
const messageController = require('../Controller/messageController');
const authController = require('../Controller/authController');
const pollController = require('../Controller/pollController');
const Student = require('../Models/studentModel');
const Faculty = require('../Models/facultyModel');

const router = express.Router({ mergeParams: true });

router.route('/').get(messageController.getClubMessages);
router.route('/vote/:id').patch(pollController.voteController).delete(pollController.removeVote);

router.use(authController.userVerification);
router.route('/').post(messageController.createMessages);
router.route('/:messageId').delete(messageController.deleteMessages);


module.exports = router;