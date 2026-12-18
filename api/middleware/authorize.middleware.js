function authorizeRole(...roles) {

    return (req, res, next) => {

        if (!req.user) {
            //HTTP response if user is unauthorized
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        if (!roles.includes(req.user.role)) {
             //HTTP response if user is not allowed to change something
            return res.status(403).json({
                success: false,
                message: "You do not have permission to perform this action."
            });
        }

        next();

    };

}

module.exports = authorizeRole;

