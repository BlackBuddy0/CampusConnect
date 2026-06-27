const mongoose = require('mongoose');
const Faculty = require('./facultyModel');

const clubSchema = mongoose.Schema({
    name : {
        type : String,
        trim : true,
        required : [true, 'A club must have a name!'],
        unique : true
    },
    photo : {
        type : String,
        default : 'default.jpeg'
    },
    description : {
        type : String,
        maxlength : [200, 'Description must be of length less than 200 words!']
    },
    advisors : {
        type : [
            {
                type : mongoose.Schema.ObjectId,
                ref : 'Faculty'
            }
        ],
        required: true,
        validate : {
            validator : function(val) {
                return val.length > 0;
            },
            message : "A club must have alteast one facluty advisor!"
        }
    },
    president : {
        type : mongoose.Schema.ObjectId,
        ref : 'Student',
        required : [true, "A club must have a President!"],
    },
    members : [
        {
            type : mongoose.Schema.ObjectId,
            ref : 'Student'
        }
    ]
});

const Club = mongoose.model('Club', clubSchema);

module.exports = Club;