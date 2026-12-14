export const validate = (schema, source = 'body') => (req, res, next) => {
    const result = schema.safeParse(req[source])

    if (!result.success) {
        const errors = {}
        for (const issue of result.error.issues) {
            const field = issue.path.join('.') || source
            if (!errors[field]) errors[field] = issue.message
        }
        return res.status(400).json({ error: 'Validation failed', errors })
    }

    if (source === 'body') {
        req.body = result.data
    } else {
        req.validated = { ...req.validated, [source]: result.data }
    }

    next()
}