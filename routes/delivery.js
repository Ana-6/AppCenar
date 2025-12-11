// routes/delivery.js - Versión simplificada
const express = require('express');
const router = express.Router();

// Middleware solo para delivery
router.use((req, res, next) => {
    if (req.session.user && req.session.user.role === 'delivery') {
        next();
    } else {
        res.redirect('/login');
    }
});

// Ruta de prueba
router.get('/', (req, res) => {
    res.send('Delivery dashboard - Funcionando');
});

module.exports = router;