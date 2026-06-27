const express = require('express');
const cors = require('cors');
const studentRouter = require('./Routes/studentRouter');
const facultyRouter = require('./Routes/facultyRouter');
const clubRouter = require('./Routes/clubRouter');
const authRouter = require('./Routes/authRouter');
const bookingRouter = require('./Routes/bookingRouter');
const globalErrorHandler = require('./Utils/globalErrorHandler');
const AppError = require('./Utils/appError');

const app = express();

const corsOptions = {
   origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
   credentials: true,
   methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
   allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
// app.options('*', cors(corsOptions));

app.use(express.json());

app.use('/campusconnect/v1/auth', authRouter)
app.use('/campusconnect/v1/students', studentRouter);
app.use('/campusconnect/v1/faculty', facultyRouter);
app.use('/campusconnect/v1/clubs', clubRouter);
app.use('/campusconnect/v1/booking', bookingRouter);

// Handle undefined routes
// app.all('*', (req, res, next) => {
//     next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
// });

// Centralized error handler
app.use(globalErrorHandler);

module.exports = app;