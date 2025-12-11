// routes/business.js - Versión simplificada
const express = require('express');
const router = express.Router();

// Middleware solo para business
router.use((req, res, next) => {
    if (req.session.user && req.session.user.role === 'business') {
        next();
    } else {
        res.redirect('/login');
    }
});

// Ruta de prueba
router.get('/', (req, res) => {
    res.send('Business dashboard - Funcionando');
});

module.exports = router;