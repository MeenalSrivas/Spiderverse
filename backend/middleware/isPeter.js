
const isPeter = (req, res, next) => {

    // Check whether req.user.role is admin




    // If not admin, return 403
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            message: "Forbidden"
        })
    }
    else {
        next()
    }

    // Otherwise call next()

};

export default isPeter;