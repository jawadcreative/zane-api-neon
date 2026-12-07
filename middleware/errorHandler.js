export function notFound(req, res, next) {
    const error = new Error(`Route not found: ${req.originalUrl}`)
    error.statusCode = 404
    error.errorCode = 'NOT_FOUND'

    next(error)
}

export function errorHandler(err, req, res, next) {
    const statusCode = err.statusCode || 500

    if (process.env.NODE_ENV !== 'production') {
        console.error(err)
    }

    res.status(statusCode).json({
        error: {
            message:
                process.env.NODE_ENV === 'production' && statusCode === 500
                    ? 'Internal server error'
                    : err.message || 'Something went wrong',

            code: err.errorCode || (
                statusCode === 404
                    ? 'NOT_FOUND'
                    : 'INTERNAL_SERVER_ERROR'
            )
        }
    })
}