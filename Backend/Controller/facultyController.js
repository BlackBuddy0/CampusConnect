const Faculty = require('../Models/facultyModel');
const catchAsync = require('../Utils/catchAsync');
const AppError = require('../Utils/appError');
const Club = require('../Models/clubModel');

exports.setAdvisorEmail = catchAsync(async (req, res, next) => {
    const advisor = await Faculty.findOne({ email : req.body.advisorEmail });
    if (!advisor) {
        return next(new AppError('Advisor not found!', 404));
    }

    req.advisor = advisor;
    next();
});

exports.getAllFaculty = catchAsync(async (req,res,next) => {
    const faculty = await Faculty.find();

    res.status(200).json({
        status : "success",
        result : faculty.length,
        faculty
    });
});

exports.getFacultyById = catchAsync(async (req,res,next) => {
    const faculty = await Faculty.findById(req.params.id).populate({
        path: 'advisorOf',
        select: 'name photo description'
    });

    res.status(200).json({
        status : 'success',
        faculty
    });
});

exports.updateFacultyProfile = catchAsync(async (req,res,next) => {
    const facultyId = req.user._id;
    const department = req.body.department;
    const officeRoom = req.body.officeRoom;
    const bio = req.body.bio;
    const linkedIn = req.body.linkedIn;
    const updatedProfile = await Faculty.findOneAndUpdate({ _id : facultyId }, { department, officeRoom, bio, linkedIn }, {
        new : true,
        runValidators : true
    });
    res.status(202).json({
        status : 'success',
        data : updatedProfile
    });
});

exports.deletefaculty = catchAsync(async (req, res, next) => {
    const advisorIn = await Club.find({ advisors : req.user.id });
    advisorIn.forEach(el => {
        if(el.advisors.length <= 1) {
            return next(new AppError('You are the only advisor in some clubs. please add another faculty in those clubs before deleting your ID', 404));
        }
        el.advisors = el.advisors.filter(
            id => id.toString() !== req.user.id.toString()
        );
    });

    await Faculty.findByIdAndDelete(req.user.id);

    res.status(204).json({
        status : 'success',
        message : 'Doc deleted successfully!'
    });
});

