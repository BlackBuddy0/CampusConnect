const Message = require('../Models/messageModel');
const Club = require('../Models/clubModel');
const catchAsync = require('../Utils/catchAsync');
const AppError = require('../Utils/appError');

const calculateExpiry = (duration) => {
    switch(duration) {
        case '1h':
            return new Date( Date.now() + 60 * 60 * 1000 );

        case '6h':
            return new Date( Date.now() + 6 * 60 * 60 * 1000 );

        case '1d':
            return new Date( Date.now() + 24 * 60 * 60 * 1000 );

        case '7d':
            return new Date( Date.now() + 7 * 24 * 60 * 60 * 1000 );

        case '30d':
            return new Date( Date.now() + 30 * 24 * 60 * 60 * 1000 );

        default:
            return new Date( Date.now() + 2*30*24*60*60*1000 );
    }
};

exports.getClubMessages = catchAsync(async (req, res, next) => {
    const clubId = req.params.id;
    const messages = await Message.find({ clubId });

    res.status(200).json({
        status: "success",
        messages
    });
});

exports.createMessages = catchAsync(async (req, res, next) => {
    const clubId = req.params.id;
    const senderId = req.user.id;
    const expiresAt = calculateExpiry(req.body.autoDelete);
    let senderModel = req.user.role;
    senderModel = senderModel.charAt(0).toUpperCase() + senderModel.slice(1);

    const club = await Club.findById(clubId);
    if(!club) {
        return next(new AppError("Club not exists!", 404));
    }

    // check if the sender is president,member or advisor
    const isPresident = req.user.role === 'student' && senderId.toString() === club.president.toString();
    const isMember = req.user.role === 'student' && club.members.some(id => id.toString() === senderId.toString());
    const isAdvisor = req.user.role === 'faculty' && club.advisors.some(id => id.toString() === senderId.toString());
    if(!(isPresident || isMember || isAdvisor)) {
        return next(new AppError("Only club president, members, and advisors can send messages!", 403));
    }

    const message = await Message.create({
        clubId,
        senderId,
        senderModel,
        type: req.body.type,
        message: req.body.message,
        metadata: req.body.metadata,
        expiresAt
    });

    res.status(201).json({
        status: "success",
        message
    });
});

exports.deleteMessages = catchAsync(async (req, res, next) => {
    // fetch message with the id
    const message = await Message.findById(req.params.messageId);
    if (!message) {
        return next(new AppError("No message found with this ID", 404));
    }

    // fetch club associated with the message to perform security role checks
    const club = await Club.findById(message.clubId);
    if (!club) {
        return next(new AppError("No club found associated with this message", 404));
    }

    // check if sender/advisor/president wants to delete message
    const userId = req.user.id;
    let permission = false;

    if (userId.toString() === message.senderId.toString()) {
        permission = true;
    } else if (req.user.role === 'student' && club.president && req.user.id.toString() === club.president.toString()) {
        permission = true;
    } else if (req.user.role === 'faculty' && club.advisors && club.advisors.some(advisorId => advisorId.toString() === req.user.id.toString())) {
        permission = true;
    }

    if (!permission) {
        return next(new AppError("You are not allowed to delete this message!", 403));
    }

    // set active = false (delete message soft-delete)
    message.active = false;
    await message.save();

    res.status(200).json({
        status: "success",
        message: "Message deleted successfully..."
    });
});