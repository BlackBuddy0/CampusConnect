const express = require('express');
const clubController = require('../Controller/clubController');
const facultyController = require('../Controller/facultyController');
const otpController = require('../Controller/otpController');
const authController = require('../Controller/authController');
const messageRouter = require('./messageRouter');
const Student = require('../Models/studentModel');
const Faculty = require('../Models/facultyModel');

const router = express.Router();
router.use(authController.protect(Student,Faculty));

router.route('/').get(clubController.getAllClubs);
router.use('/:id/chat' , messageRouter);

router.use(authController.userVerification);

router.route('/').post(clubController.setClubPhoto, clubController.resizeClubPhoto, facultyController.setAdvisorEmail, otpController.verifyOTP, clubController.createClub);
router.route('/:id').post(clubController.addMember).delete(facultyController.setAdvisorEmail, otpController.verifyOTP, clubController.deleteClub);
router.post('/:id/add-advisor', clubController.addAdvisor);
router.post('/:id/remove-member', clubController.removeMember);
router.post('/:id/leave-club', clubController.leaveClub);
router.route('/:id/transfer-presidency').post(clubController.transferPresidency);

module.exports = router;