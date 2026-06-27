const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const facultySchema = mongoose.Schema({
    name : {
        type : String,
        trim : true,
        required : [true, "A faculty must have a name!"],
    },
    email : {
        type : String,
        trim : true,
        lowercase: true,
        required : [true, 'A faculty must have a email!'],
        unique : true,
        validate : {
            validator : function(val) {
                if (!val) return false;
                const parts = val.split('@');
                if (parts.length !== 2) return false;

                const [emailName, domain] = parts;

                return (
                    emailName.length > 0 &&
                    !/^\d/.test(emailName) &&
                    domain === 'iiitbhopal.ac.in'
                );
            },
            message : "Enter a valid faculty email!"
        }
    },
    role : {
        type : String,
        default : 'faculty',
        enum : ['faculty']
    },
    bio : {
        type : String
    },
    department : {
        type : String,
        enum : ['Electronics & Communication Engineering', 'Computer Science & Engineering', 'Information Technology', 'Physics', 'Mathematics']
    },
    officeRoom : {
        type : String
    },
    linkedIn : {
        type : String,
        validate: {
            validator : (value) => {
                if(!value) return true;
                const url = new URL(value);
                return [
                    'linkedin.com',
                    'www.linkedin.com'
                ].includes(url.hostname);
            },
            message: 'Must be a valid URL with http://linkedin.com/ or https://www.linkedin.com/'
        }
    },
    password : {
        type : String,
        required : [true, 'Please Enter a password!'],
        trim : true,
        minlength : [6, 'Password must have length more than 6'],
        maxlength : [30, 'Password must have length of less than 30'],
        select : false
    },
    passwordConfirm : {
        type : String,
        required : [true, 'Password Confirm is required'],
        trim : true,
        validate : {
            validator : function(val) {
                return this.password === val;
            },
            message : "password and confirm password must be same!"
        }
    },
    isVerified : {
        type : Boolean,
        default : true
    },
    createdAt : {
        type : Date,
        default : Date.now()
    },
    passwordChangedAt : {
        type : Date
    }
},{
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

facultySchema.virtual('advisorOf', {
    ref : 'Club',
    localField : '_id',       // iss model me kis name se hai compare krne wali field
    foreignField : 'advisors'  // ref wale model me kis name se hai field
})

facultySchema.pre('validate', function(next) {
    if (this.email && typeof this.email === 'string') {
        this.email = this.email.trim().toLowerCase();
    }
    next();
});

facultySchema.pre('save', async function() {
    if(!this.isModified('password')) return;

    this.passwordChangedAt = Date.now() - 1000;
    this.password = await bcrypt.hash(this.password, 12);
    this.passwordConfirm = undefined;
});

facultySchema.methods.checkPassword = async (enteredPassword, userPassword) => {
    return await bcrypt.compare(enteredPassword, userPassword);
}

facultySchema.methods.passwordChangeAfter = function(tokenIssuedAt) {
    if(this.passwordChangedAt) {
        const changeTime = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
        return changeTime > tokenIssuedAt;
    }
    return false;
}

const Faculty = mongoose.model('Faculty', facultySchema);

module.exports = Faculty;