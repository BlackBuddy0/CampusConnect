const catchAsync = require('../Utils/catchAsync')
const Message = require('../Models/messageModel');
const AppError = require('../Utils/appError');

const pollFetcher = async (pollId) => {
    const poll = await Message.findById(pollId).select('+active');

    // check if message is available or message type is poll or not
    if(!poll || poll.type !== "poll" || poll.active !== true) {
        throw new AppError("Poll not found!", 404);
    }

    return poll;
}

const removePreviousVote = async (poll, userId) => {
    poll.metadata.pollOptions.forEach(option => {
        option.votes = option.votes.filter(
            id => id.toString() !== userId.toString()
        );
    });
}

exports.voteController = catchAsync(async (req,res,next) => {
    // fetch message
    const poll = await pollFetcher(req.params.id);

    const userId = req.user.id;
    const optionIndex = req.body.optionIndex;

    // Remove old vote
    removePreviousVote(poll, userId);

    // add new vote
    poll.metadata.pollOptions[optionIndex].votes.push(userId);

    // IMPORTANT because poll.metadata is a mixed so mongoose do not directly tract the changes in mixed that's why it is important
    poll.markModified('metadata');

    // save poll
    await poll.save();

    res.status(200).json({
        status: 'success',
        data: poll
    });
});

exports.removeVote = catchAsync(async (req, res, next) => {
    // fetch message 
    const poll = await pollFetcher(req.params.id);

    const userId = req.user.id;
    const optionIndex = req.body.optionIndex;

    // Remove old vote
    removePreviousVote(poll, userId);

    // IMPORTANT
    poll.markModified('metadata');

    await poll.save();

    res.status(202).json({
        status : "success",
        data : poll
    })
});