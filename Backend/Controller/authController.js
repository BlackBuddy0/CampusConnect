const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { promisify } = require('util');
const Student = require('../Models/studentModel');
const Faculty = require('../Models/facultyModel');
const Club = require('../Models/clubModel');
const Message = require('../Models/messageModel');
const catchAsync = require('../Utils/catchAsync');
const AppError = require('../Utils/appError');
const { Model } = require('mongoose');
const Email = require('../Utils/email');

const createToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN
    });
};

exports.signup = Model => catchAsync(async (req, res, next) => {
    const doc = await Model.create({
        name: req.body.name,
        email : req.body.email,
        password: req.body.password,
        scholarNo : req.body.scholarNo,
        passwordConfirm: req.body.passwordConfirm,
        passwordChangeAt: req.body.passwordChangeAt,
        department : req.body.department
    });

    const token = createToken(doc._id, doc.role);

    res.status(200).json({
        status: 'success',
        token,
        data: {
            doc
        }
    });
});

exports.login = catchAsync(async (req, res, next) => {
    const email = req.body.email.toLowerCase().trim();
    const password = req.body.password;

    if (!email || !password) {
        return next(new AppError('Please enter email and password to login!', 400));
    }

    let doc = await Student.findOne({ email }).select('+password');
    if (!doc) {
        doc = await Faculty.findOne({ email }).select('+password');
    }

    if (!doc || !(await doc.checkPassword(password, doc.password))) {
        return next(new AppError('Wrong email or password!', 400));
    }

    doc.password = undefined;
    const token = createToken(doc._id, doc.role);
    res.status(200).json({
        status: 'success',
        token,
        data: {doc}
    });
});

exports.forgotPassword = catchAsync(async (req,res,next) => {
    const email = req.body.email?.trim().toLowerCase();
    if(!email) {
        return next(new AppError("Enter email to change password!", 404));
    }
    
    const password = req.body.password?.trim();
    if(!password || password.trim().length < 6 || password.trim().length > 30) {
        return next(new AppError("Plese enter a valid password!", 400));
    }
    
    let user = await Student.findOne({ email }).select('+password');
    if (!user) {
        user = await Faculty.findOne({ email }).select('+password');
    }
    if(!user) {
        return next(new AppError("email does not exist", 404));
    }
    
    user.password = password;
    await user.save();

    res.status(202).json({
        status : "success",
        message : "Password update successfully!"
    });
});

exports.changePassword = catchAsync(async (req,res,next) => {    
    const password = req.body.password?.trim();
    if (!req.body.newPasswordConfirm) {
        return next(new AppError('Please confirm your new password', 400));
    }

    let user;
    if(req.user.role === 'student') {
        user = await Student.findById(req.user.id).select('+password');
    } else if(req.user.role === 'faculty') {
        user = await Faculty.findById(req.user.id).select('+password')
    }
    if(!user || !(await user.checkPassword(password, user.password))) {
        return next(new AppError("Wrong password!", 401));
    }    

    user.password = req.body.newPassword;
    user.passwordConfirm = req.body.newPasswordConfirm;

    await user.save();
    res.status(200).json({
        status : "success",
        message : "Password update successfully!"
    });
});

exports.protect = (...Models) => catchAsync(async (req, res, next) => {
    let token;
    // 1) Check if user sent authorization token
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }
    if (!token) {
        return next(new AppError('Please login to access this functionality!', 401));
    }

    // 2) Verify token
    let decoded;
    try {
        decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET);
    } catch (err) {
        return next(new AppError('Invalid token or token expired, please login again!', 401));
    }

    if (!decoded || !decoded.id || !decoded.role) {
        return next(new AppError('Invalid token payload, please login again!', 401));
    }

    // 3) Select correct model using role directly (no looping)
    let currentUser;
    if (decoded.role === 'student') {
        currentUser = await Student.findById(decoded.id);
    } else if (decoded.role === 'faculty') {
        currentUser = await Faculty.findById(decoded.id);
    }

    if (!currentUser) {
        return next(new AppError('User with this token does not exist!', 401));
    }

    // 4) Check if user changed password after issuing token
    if (currentUser.passwordChangeAfter(decoded.iat)) {
        return next(new AppError('Password changed recently, please login again!', 401));
    }

    // Attach req.user safely
    req.user = currentUser;
    next();
});

exports.restrictedTo = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return next(new AppError('You are not allowed to do this...', 403));
        }
        next();
    };
};

exports.userVerification = (req,res,next) => {
    if(!req.user.isVerified) {
        return next(new AppError('Please verify your student id first!', 403));
    }
    next();
};

exports.deleteUser = catchAsync(async (req, res, next) => {
    const userRole = req.user.role;
    // If the user is a Faculty
    if(userRole === 'faculty') {
        const userId = req.user.id;

        // Fetch club in which user is advisor
        const advisorIn = await Club.find({ advisors : userId });

        // Check if the user is the only advisor in those club
        for (const club of advisorIn) {
            if(club.advisors.length <= 1) {
                return next(new AppError('You are the only advisor in some clubs. please add another faculty in those clubs before deleting your ID', 404));
            }
        }

        // remove the user from those club
        await Club.updateMany({ advisors: req.user.id },
            { $pull: {advisors: req.user.id} }
        );

        // fetch all polls
        const polls = await Message.find({ type: 'poll' });

        // remove votes of the user from all the polls
        for(const poll of polls) {
            poll.metadata.pollOptions.forEach(option => {
                option.votes = option.votes.filter(
                    id => id.toString() !== userId.toString()
                )
            });
            await poll.save();
        }

        // delete faculty
        await Faculty.findByIdAndDelete(userId);

    // If the user is a student
    } else if (userRole === 'student') {
        const userId = req.user.id;

        // fetch clubs in which the user is president
        const presidentClub = await Club.findOne({president: userId});

        if(presidentClub) {
            return next(new AppError("You are president in some clubs, please transfer presidency before deletion!", 403));
        }

        // fetch clubs in which the user is member
        const memberIn = await Club.find({ members : userId });

        // Remove user from all Clubs
        await Club.updateMany({ members : userId }, {
            $pull : {members : userId}
        });

        // fetch all polls
        const polls = await Message.find({ type: 'poll' });

        // remove votes of the user from all the polls
        for(const poll of polls) {
            poll.metadata.pollOptions.forEach(option => {
                option.votes = option.votes.filter(
                    id => id.toString() !== userId.toString()
                )
            });
            await poll.save();
        }

        // delete student
        await Student.findByIdAndDelete(userId);
    }

    res.status(200).json({
        status : "success",
        message : "User Deleted Successfully!"
    });
});

