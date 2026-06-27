const mongoose = require('mongoose')
const dotenv = require('dotenv');
dotenv.config({path : './config.env'});
const app = require('./app');

const DB = process.env.DATABASE.replace('<db_password>',process.env.DATABASEpassword);
mongoose.connect(DB).then(() => console.log("DB connect successfuly!"));

const port = process.env.PORT || 5000;
app.listen(port, () => {
    console.log(`App running on port ${port}`);
});