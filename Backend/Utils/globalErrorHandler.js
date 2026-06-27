module.exports = (err, req, res, next) => {
    err.statusCode = err.statusCode || 500;
    err.status = err.status || 'error';

    // In production we send clean formatted operational error responses
    res.status(err.statusCode).json({
        status: err.status,
        message: err.message
    });
};
