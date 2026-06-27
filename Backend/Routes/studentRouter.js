const express = require('express');
const authController = require('../Controller/authController');
const studentController = require('../Controller/studentController');
const otpController = require('../Controller/otpController');
const Student = require('../Models/studentModel');

const router = express.Router();

router.post('/signup', otpController.verifyOTP, authController.signup(Student));

router.use(authController.protect(Student));

router.route('/').get(studentController.getAllStudents).delete(otpController.verifyOTP, studentController.deleteStudent);
router.route('/:id').get(studentController.getStudentById);
router.route('/update-profile').patch(studentController.updateStudentProfile);

module.exports = router;