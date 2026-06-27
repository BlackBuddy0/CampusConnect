const express = require('express');
const authController = require('../Controller/authController');
const facultyController = require('../Controller/facultyController');
const otpController = require('../Controller/otpController');
const Faculty = require('../Models/facultyModel');

const router = express.Router();

router.post('/signup', otpController.verifyOTP, authController.signup(Faculty));

router.use(authController.protect(Faculty));

router.route('/').get(facultyController.getAllFaculty).delete(otpController.verifyOTP, facultyController.deletefaculty);
router.route('/:id').get(facultyController.getFacultyById);
router.route('/update-profile').patch(facultyController.updateFacultyProfile);

module.exports = router;