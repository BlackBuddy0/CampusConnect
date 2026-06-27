const multer = require('multer')
const sharp = require('sharp');
const Student = require('../Models/studentModel');
const Faculty = require('../Models/facultyModel');
const Club = require('../Models/clubModel');
const catchAsync = require('../Utils/catchAsync');
const AppError = require('../Utils/appError');
const Message = require('../Models/messageModel');

const multerStorage = multer.memoryStorage();
const multerFilter = (req, file, cb) => {
    if(file.mimetype.startsWith('image')) {
        cb(null, true);
    } else {
        cb(new AppError("File should be an Image!",400), false);
    }
}

const upload = multer({
    storage : multerStorage,
    fileFilter : multerFilter
});

exports.resizeClubPhoto = async(req, res, next) => {
    if(!req.file) return next();

    req.file.fileName = `club-${req.body.name}-${Date.now()}.jpeg`;    // we need to explicitly set the file name because when we do multer.memorystorage, it didn't set the fileName field

    await sharp(req.file.buffer)
        .resize(500,500)
        .toFormat('jpeg')
        .jpeg({ quality: 90 })
        .toFile(`public/Clubs/${req.file.fileName}`);
    
    next();
}

exports.setClubPhoto = upload.single('photo');

exports.getAllClubs = catchAsync(async (req, res, next) => {
    const clubs = await Club.find();

    res.status(200).json({
        status: "success",
        results: clubs.length,
        clubs
    });
});

exports.createClub = catchAsync(async (req, res, next) => {
    const { name } = req.body;
    const advisorId = req.advisor.id;
    const description = req.body.description || null;
    const photo = req.file.fileName || null;

    // 1) The one who create the club will be consider as president 
    if(req.user.role === 'faculty') {
        return next(new AppError("Only a student can create a club!"));
    }
    const president = req.user._id;

    // 2) check if advisors exist
    const advisor = await Faculty.findById(advisorId);
    if(!advisor) {
        return next(new AppError('Advisor not found!', 404));
    }

    // 4) create club
    const newClub = await Club.create({
        name,
        description,
        photo,
        advisors: [advisorId],
        president
    });

    res.status(201).json({
        status: "success",
        data: {
            newClub
        }
    });
});

exports.addAdvisor = catchAsync(async (req, res, next) => {
    // 1) Check if club exists
    const club = await Club.findById(req.params.id);
    if (!club) {
        return next(new AppError("No club exists with this ID", 400));
    }

    // 2) Check if user is club advisor or president
    let permission = false;
    if (req.user.role === 'student' && req.user.id.toString() === club.president.toString()) {
        permission = true;
    } else if (req.user.role === 'faculty' && club.advisors.some(advisorId => advisorId.toString() === req.user.id.toString())) {
        permission = true;
    }

    if (!permission) {
        return next(new AppError("You are not allowed to add members!", 403));
    }

    const email = req.body.email
    const newAdvisor = await Faculty.findOne({ email });

    if(!newAdvisor) {
        return next(new AppError("Please ensure they sign up properly!", 404))
    }

    club.advisors = club.advisors.filter(
        id => id.toString() !== newAdvisor._id.toString()
    );

    club.advisors.push(newAdvisor._id);
    await club.save();

    res.status(200).json({
        status: "success",
        club
    });
});

exports.addMember = catchAsync(async (req, res, next) => {
    // 1) Check if club exists
    const club = await Club.findById(req.params.id);
    if (!club) {
        return next(new AppError("No club exists with this ID", 400));
    }

    // 2) Check if user is club advisor or president
    let permission = false;
    if (req.user.role === 'student' && req.user.id.toString() === club.president.toString()) {
        permission = true;
    } else if (req.user.role === 'faculty' && club.advisors.some(advisorId => advisorId.toString() === req.user.id.toString())) {
        permission = true;
    }

    if (!permission) {
        return next(new AppError("You are not allowed to add members!", 403));
    }

    const email = req.body.email
    const newMember = await Student.findOne({ email });

    if(!newMember) {
        return next(new AppError("Please ensure they sign up properly!", 404))
    }

    if(newMember._id.toString() === club.president.toString()) {
        return next(new AppError("The Student is the Club president!", 400));
    }

    club.members = club.members.filter(
        id => id.toString() !== newMember._id.toString()
    );

    club.members.push(newMember._id);
    await club.save();

    res.status(200).json({
        status: "success",
        club
    });
});

exports.removeMember = catchAsync(async (req, res, next) => {
    // 1) Check if club exists
    const club = await Club.findById(req.params.id);
    if (!club) {
        return next(new AppError("No club exists with this ID", 400));
    }

    // 2) Check if user is club advisor or president
    let permission = false;
    if (req.user.role === 'student' && req.user.id.toString() === club.president.toString()) {
        permission = true;
    } else if (req.user.role === 'faculty' && club.advisors.some(advisorId => advisorId.toString() === req.user.id.toString())) {
        permission = true;
    }

    if (!permission) {
        return next(new AppError("You are not allowed to add members!", 403));
    }

    const email = req.body.email.toLowerCase().trim();
    const memberToRemove = await Student.findOne({ email });

    if(!memberToRemove) {
        return next(new AppError("Please ensure they sign up properly!", 404))
    }

    club.members = club.members.filter(
        id => id.toString() !== memberToRemove._id.toString()
    );
    await club.save();

    res.status(200).json({
        status: "success",
        club
    });
});

exports.leaveClub = catchAsync(async (req, res, next) => {
    const user = req.user;

    // fetch club
    const club = await Club.findById(req.params.id);
    if(!club) {
        return next(new AppError("No club exists with this ID", 400));
    }

    if(user.role === 'student') {
        if( club.president && club.president.toString() === user._id.toString() ) {
            return next(new AppError('President cannot leave the club.', 400));
        }

        // Check if the member belongs to this club?
        const isMember = club.members.some(
            id => id.toString() === user._id.toString()
        )
        if(!isMember) {
            return next(new AppError("You are not a member of this club!", 400));
        }

        // remove member
        club.members = club.members.filter(
            id => id.toString() !== user._id.toString()
        );
    } else if(user.role === 'faculty') {
        if(club.advisors.length <= 1) return next(new AppError('Atleast 1 advisor is required in the club!'));

        // Check if the faculty belongs to the club
        const isAdvisor = club.advisors.some(
            id => id.toString() === user._id.toString()
        )
        if(!isAdvisor) {
            return next(new AppError("You are not an advisor of this club!", 400));
        }

        // Remove advisor
        club.advisors = club.advisors.filter(
            id => id.toString() !== user._id.toString()
        );
    }

    await club.save();
    res.status(200).json({
        status: "success",
        message : "User left the club!"
    });
});

exports.transferPresidency = catchAsync(async (req, res, next) => {
    const user = req.user;

    // fetch club
    const club = await Club.findById(req.params.id);
    if(!club) {
        return next(new AppError("No club exists with this ID", 400));
    }
    
    const oldPresident = club.president;
    const newPresident = await Student.findById(req.body.newPresident);
    if(!newPresident || !newPresident.isVerified) {
        return next(new AppError("They are not allowed to be president of this Club", 400));
    }

    if(club.president.toString() === newPresident._id.toString()) {
        return next(new AppError("The Student is already the president!", 400)); 
    }

    // check if the user is the president
    let permission = false;
    if( user.role === 'student' && user._id.toString() === club.president.toString() ) {
        permission = true;
    } else if( user.role === 'faculty' && club.advisors.some( id => id.toString() === user._id.toString())) {
        permission = true;
    }
    if(!permission) {
        return next(new AppError("You are not allowed to transfer presidency!"));
    }

    // check if the new president is the member of the club
    const isMember = club.members.some(
        id => id.toString() === newPresident._id.toString()
    );
    if(!isMember) {
        return next(new AppError("New President must be a member of the club!", 400));
    }

    // remove the new president from members
    club.members = club.members.filter(
        id => id.toString() !== newPresident._id.toString()
    );

    // add the old president to members
    if( !club.members.some(id => id.toString() === club.president.toString()) ){
        club.members.push(oldPresident);
    }

    // transfer Presidency
    club.president = newPresident._id;
    await club.save();

    res.status(202).json({
        status : "success",
        message : "Club President Changed!"
    });
});

exports.deleteClub = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const advisorId = req.advisor.id;

    // fetch club
    const club = await Club.findById(req.params.id);
    if(!club) {
        return next(new AppError("Club with this ID is not found!", 404));
    }

    // Check if the user is the president or the Advisor
    const isPresident = club.president.toString() === userId.toString();
    const isAdvisor = club.advisors.some(id => id.toString() === userId.toString());
    const verifiedAdvisor = club.advisors.some(id => id.toString() === advisorId.toString());    // do the advisor who verifies OTP belong to the club

    if(!(isPresident || isAdvisor)) {
        return next(new AppError("You are not allowed to delete club!", 400));
    }

    // Check if the OTP is sent to a faculty or any random user
    if(!(verifiedAdvisor)) {
        return next(new AppError("Verification failed!", 400));
    }

    // delete all club messages
    await Message.deleteMany({ clubId : club._id });

    // delete club
    await Club.findByIdAndDelete(club._id);

    res.status(200).json({
        status : "success",
        message : "Club deleted successfully!"
    });
});