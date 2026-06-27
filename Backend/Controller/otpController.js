const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const validator = require('validator')
const Email = require('../Utils/email');
const catchAsync = require('../Utils/catchAsync')
const OTP = require('../Models/otpModel');
const AppError = require('../Utils/appError');

const generateOTP = () => {
    return crypto.randomInt(100000, 999999).toString();
};

const verifyDetails = (purpose,email,next) => {
    const allowedPurposes = [
        'Sign Up',
        'Password Change',
        'Club Request',
        'Delete User',
        'Delete Club'
    ];

    if (!allowedPurposes.includes(purpose)) {
        return next(
            new AppError('Invalid OTP purpose!', 400)
        );
    }

    if (!validator.isEmail(email)) {
        return next(
            new AppError(
                'Please enter a valid email!',
                400
            )
        );
    }
}

exports.verifyOTP = catchAsync(async (req,res,next) => {
    const email = req.advisor?.email?.toLowerCase().trim() || req.body.email?.toLowerCase().trim();
    const purpose = req.body.purpose;
    const otp = req.body.otp;

    if(!email || !otp || !purpose) {
        return next(new AppError('Please enter email and otp!', 400))
    }

    verifyDetails(purpose,email,next);

    const OTPdoc = await OTP.findOne({ email, purpose }).select('+otpHash');
    if(!OTPdoc || OTPdoc.attempts>3) {
        return next(new AppError('Invalid OTP request', 429));
    }

    if(!(await OTPdoc.checkOTP(otp, OTPdoc.otpHash))) {
        OTPdoc.attempts++;
        await OTPdoc.save({ validateBeforeSave: false });
        return next(new AppError('Wrong OTP!', 400))
    }

    await OTPdoc.deleteOne();
    next();
});

exports.sendOTP = catchAsync(async (req,res,next) => {
    const email = req.body.email.toLowerCase().trim();
    const purpose = req.body.purpose;
    if(!email || !purpose) {
        return next(new AppError("Please enter email and purpose for OTP verification!"));
    }

    verifyDetails(purpose,email,next);

    const otp = generateOTP();

    const OTPdoc = await OTP.findOneAndUpdate(
        { email, purpose },
        {
            otpHash: await bcrypt.hash(otp, 12),
            attempts: 0,
            expiresAt: new Date(Date.now() + 10 * 60 * 1000)
        },
        {
            upsert: true,
            new: true,
            runValidators : true
        }
    );

    if(!OTPdoc) {
        return next(new AppError("Failed to create OTP!, please try again" , 500));
    }

    const info = await new Email(email).sendOTP(purpose, otp);

    if(!info.accepted || info.accepted.length === 0) {
        await OTPdoc.deleteOne();
        return next(new AppError("Email delivery failed! Please try again", 500));
    }

    res.status(200).json({
        status: 'success',
        message: 'OTP sent successfully'
    });
});

