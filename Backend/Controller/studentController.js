const Student = require('../Models/studentModel');
const catchAsync = require('../Utils/catchAsync');
const appError = require('../Utils/appError');

exports.getAllStudents = catchAsync(async (req,res,next) => {
    const students = await Student.find();

    res.status(200).json({
        status : 'success',
        result : students.length,
        data : {
            students
        }
    });
});

exports.getStudentById = catchAsync(async (req,res,next) => {
    const student = await Student.findById(req.params.id).populate({
        path: 'memberOf',
        select: 'name photo description'
    }).populate({
        path: 'presidentOf',
        select: 'name photo description'
    });

    res.status(200).json({
        status : 'success',
        data : {
            student
        }
    });
});

exports.updateStudentProfile = catchAsync(async (req,res,next) => {
    const studentId = req.user._id;
    const hostel = req.body.department;
    const bio = req.body.bio;
    const linkedIn = req.body.linkedIn;
    const updatedProfile = await Student.findOneAndUpdate({ _id : studentId }, { hostel, bio, linkedIn }, {
        new : true,
        runValidators : true
    });
    res.status(202).json({
        status : 'success',
        data : updatedProfile
    });
});

exports.deleteStudent = catchAsync(async (req, res, next) => {
    await Student.findByIdAndDelete(req.user.id);

    res.status(204).json({
        status : 'success',
        message : 'Doc deleted successfully!'
    });
});