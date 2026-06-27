const nodemailer = require('nodemailer');
const pug = require('pug');
const htmlToText = require('html-to-text');

module.exports = class Email {
    constructor(email) {
        this.to = email;
        this.from = `CampusConnect <${process.env.EMAIL_USERNAME}`;
    }

    newTranspoter() {
        return nodemailer.createTransport({
            service : 'gmail',
            auth : {
                user : process.env.EMAIL_USERNAME,
                pass : process.env.EMAIL_PASSWORD
            }
        });
    }

    async send(template, purpose, otp) {
        const html = await pug.renderFile(`${__dirname}/../views/emails/${template}.pug`, {
            otp,
            purpose
        });

        const mailOptions = {
            from: this.from,
            to: this.to,
            subject : purpose,
            html,
            text : htmlToText.toString(html)
        }

        return await this.newTranspoter().sendMail(mailOptions);
    }

    async sendOTP(purpose, otp) {
        return await this.send('OTP', purpose, otp);
    }
}