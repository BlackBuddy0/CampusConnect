const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const otpSchema = new mongoose.Schema({
    email : {
        type : String,
        required : [true, 'A User must have an Email!'],
        lowercase: true,
        trim: true,
        validate : {
            validator : validator.isEmail,
            message : "Please enter a valid email"
        }
    },
    purpose : {
        type : String,
        enum : ["Sign Up" , "Password Change" , "Club Request", "Delete User", "Delete Club"],
        required : [true, "Please enter purpose"]
    },
    otpHash : {
        type : String,
        required : true,
        trim : true,
        select : false
    },
    expiresAt : {
        type : Date,
        required : true
    },
    attempts : {
        type : Number,
        default : 0
    }
});

otpSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

otpSchema.index(
   { email: 1, purpose: 1 },
   { unique: true }
);

// otpSchema.pre('save', async function() {
//     if(!this.isModified('otpHash')) return;

//     this.otpHash = await bcrypt.hash(this.otpHash, 12);
//     this.expiresAt = Date.now() + 10*60*1000;
// });

otpSchema.methods.checkOTP = async function(enteredOTP, userOTP) {
    return await bcrypt.compare(enteredOTP, userOTP);
}

const OTP = mongoose.model('OTP', otpSchema);

module.exports = OTP;