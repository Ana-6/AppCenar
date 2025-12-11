const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Middleware para redireccionar si ya está logueado
const redirectIfLoggedIn = (req, res, next) => {
    if (req.session.user) {
        // Redirigir según el rol
        return res.redirect('/' + req.session.user.role);
    }
    next();
};

// Rutas de autenticación
router.get('/', redirectIfLoggedIn, (req, res) => {
    res.redirect('/login');
});

router.get('/login', redirectIfLoggedIn, authController.showLogin);
router.post('/login', authController.login);

router.get('/register', redirectIfLoggedIn, (req, res) => {
    res.render('auth/register', { title: 'Registro' });
});

router.post('/register/client', authController.registerClient);

router.get('/logout', authController.logout);

module.exports = router;