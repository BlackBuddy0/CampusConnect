const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const catchAsync = require('../Utils/catchAsync');
const AppError = require('../Utils/appError');
const Club = require('../Models/clubModel');

exports.getCheckOutSession = (req, res, next) => {
    // 1) Get the Club details
    const club = await Club.findById(req.params.clubId);

    // 2) Create Checkout session
    const session = await stripe.Checkout.sessions.create({
        payment_method_types = ['card'],
        success_url = `${req.protocol}://${req.get('host')}/`,
        return_url = `${req.protocol}://${req.get('host')}//clubs`,
        customerEmail = req.user.email,
        customer_reference_id = req.params.clubId,
        line_items = [
            {
                name : `${club.name} Club`,
                description : club.description,
                amount : 100,
                currency : 'INR',
                quantity : 1
            }
        ]
    })

    // 3) Send Checkout Session as response
    res.status(200).json({
        status : "success",
        session
    })
}