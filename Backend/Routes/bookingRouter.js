const express = require('express');
const bookingController = require('../Controller/bookingController');
const authController = require('../Controller/authController');
const Student = require('../Models/studentModel');
const Faculty = require('../Models/facultyModel');

const router = express.Router();

//This do not follow the REST principle as it only for the user to get a session
router.get('/getCheckOutSession/:clubId', authController.protect(Student,Faculty) , bookingController.getCheckOutSession);

module.exports = router;