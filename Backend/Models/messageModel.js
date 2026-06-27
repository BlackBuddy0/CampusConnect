const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    clubId : {
        type : mongoose.Schema.ObjectId,
        ref : "Club",
        required : [true , "Every message must have a club id!"]
    },
    senderId: {
        type: mongoose.Schema.ObjectId,
        required: [true, "Message should have a sender id!"],
        refPath: "senderModel"
    },
    senderModel: {
        type: String,
        required: true,
        enum: ["Student", "Faculty"]
    },
    type: {
        type: String,
        enum: ["text", "event", "announcement", "poll", "notice"],
        default: "text"
    },
    message : {
        type : String,
        trim : true,
        required : [true, "Every message must have a text!"]
    },
    metadata : {
        type : mongoose.Schema.Types.Mixed
    },
    createdAt : {
        type : Date,
        default : Date.now
    },
    expiresAt : {
        type : Date,
        default : Date.now() + 2*30*24*60*60*1000
    },
    active : {
        type : Boolean,
        default : true,
        select : false
    }
});

messageSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

messageSchema.index({ clubId: 1, createdAt: -1 });

messageSchema.pre(/^find/, async function() {
    this.find({ active : { $ne : false } });
});

const Message = mongoose.model('Message', messageSchema);

module.exports = Message;