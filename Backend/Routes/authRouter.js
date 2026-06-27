const express = require('express');
const authController = require('../Controller/authController');
const otpController = require('../Controller/otpController');
const Student = require('../Models/studentModel');
const Faculty = require('../Models/facultyModel');

const router = express.Router();

router.post('/login', authController.login);
router.post('/send-otp', otpController.sendOTP);
router.patch('/forgot-password', otpController.verifyOTP, authController.forgotPassword)

router.use(authController.protect(Student,Faculty));
router.patch('/change-password', authController.changePassword);
router.delete('/delete-account', otpController.verifyOTP, authController.deleteUser);

module.exports = router;