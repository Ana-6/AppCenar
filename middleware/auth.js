module.exports = {
    isAuthenticated: (req, res, next) => {
        if (req.session.user) {
            return next();
        }
        res.redirect('/');
    },

    isClient: (req, res, next) => {
        if (req.session.user && req.session.user.role === 'client') {
            return next();
        }
        res.redirect('/');
    },

    isBusiness: (req, res, next) => {
        if (req.session.user && req.session.user.role === 'business') {
            return next();
        }
        res.redirect('/');
    },

    isDelivery: (req, res, next) => {
        if (req.session.user && req.session.user.role === 'delivery') {
            return next();
        }
        res.redirect('/');
    },

    isAdmin: (req, res, next) => {
        if (req.session.user && req.session.user.role === 'admin') {
            return next();
        }
        res.redirect('/');
    }
};