const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');
const AppError = require('../Utils/appError')

const studentSchema = new mongoose.Schema({
    name : {
        type : String,
        required : [true , 'A student must have a name!'],
        trim : true
    },
    scholarNo : {
        type : String,
        required: [
            function() {
                return !this.isOfficialEmail();
            },
            'Scholar number is required when using a personal email'
        ],
        trim : true,
        unique : true
    },
    admissionYear : {
        type : Number,
        required : true
    },
    branch : {
        type : String,
        enum : ['Computer Science and Engineering' , 'Information Technology' , 'Electronics and Communication' , 'Artificial Intelligence' , 'Data Science' , 'Cyber Security' , 'Cyber Physical System' , 'Mathematics and Computing' , 'Physics and Computational Engineering'],
        required : true
    },
    email : {
        type : String,
        required : [true, 'A student must have an Email!'],
        unique : true,
        lowercase: true,
        trim: true,
        validate : {
            validator : validator.isEmail,
            message : "Please enter a valid email"
        }
    },
    role : {
        type : String,
        enum : ['student'],
        default : 'student'
    },
    bio : {
        type : String,
        trim : true,
        maxlength : [100, "Bio should be less than 100 words"]
    },
    hostel : {
        type : String,
        enum : ['BHEL', 'NITTTR', 'SSSCW', 'Non-Hosteller'],
        default : 'Non-Hosteller'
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
        maxlength : [30, 'Password can have length of less than 30'],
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
        default : false
    },
    createdAt : {
        type : Date,
        default : Date.now
    },
    passwordChangedAt : {
        type : Date
    }
},{
    toJSON : { virtuals: true },
    toObject : { virtuals: true }
});

studentSchema.virtual('presidentOf', {
    ref : 'Club',
    localField : '_id',
    foreignField : 'president'
});

studentSchema.virtual('memberOf', {
    ref : 'Club',
    localField : '_id',
    foreignField : 'members'
});

studentSchema.pre('validate', function(next) {
    if (this.email && typeof this.email === 'string') {
        this.email = this.email.trim().toLowerCase();

        if(this.isOfficialEmail()) {
            if(this.email[2] !== 'u') {
                this.invalidate(
                    'email',
                    'Currently only Btech students are supported!'
                );
                return next();
            }
            this.isVerified = true;
            this.scholarNo = this.email.split('@')[0];
        }

        if(!this.scholarNo) {
            return next();
        }

        this.scholarNo = this.scholarNo.toUpperCase();

        // Extract admission year
        const yearPrefix = this.scholarNo.slice(0, 2);
        if (yearPrefix && !isNaN(yearPrefix)) {
            this.admissionYear = 2000 + Number(yearPrefix);
        }

        // Extract branch code
        const branchCode = this.scholarNo.slice(4, 6);
        const branchMap = {
            "10": "Electronics and Communication",
            "20": "Computer Science and Engineering",
            "30": "Information Technology",
            "21": "Artificial Intelligence",
            "22": "Cyber Physical System",
            "23": "Cyber Security",
            "24": "Data Science",
            "40": "Mathematics and Computing",
            "50": "Physics and Computational Engineering"
        };

        this.branch = branchMap[branchCode] || this.branch;
    }
    next();
});

studentSchema.pre('save', async function() {
    if(!this.isModified('password')) return;

    this.passwordChangedAt = Date.now() - 1000;
    this.password = await bcrypt.hash(this.password, 12);
    this.passwordConfirm = undefined;
});

studentSchema.methods.isOfficialEmail = function() {
    const parts = this.email.split('@');
    if (parts.length !== 2) return false;

    const [emailName, domain] = parts;

    return (
        emailName.length > 0 &&
        /^\d/.test(emailName) &&
        domain === 'iiitbhopal.ac.in'
    );
}

studentSchema.methods.checkPassword = async (enteredPassword, userPassword) => {
    return await bcrypt.compare(enteredPassword, userPassword);
}

studentSchema.methods.passwordChangeAfter = function(tokenIssuedAt) {
    if(this.passwordChangedAt) {
        const changeTime = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
        return changeTime > tokenIssuedAt;
    }
    return false;
}

const Student = mongoose.model('Student', studentSchema);

module.exports = Student;