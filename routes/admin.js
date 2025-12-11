// routes/admin.js - Versión simplificada que funciona
const express = require('express');
const router = express.Router();

// Middleware solo para admin
router.use((req, res, next) => {
    if (req.session.user && req.session.user.role === 'admin') {
        next();
    } else {
        res.redirect('/login');
    }
});

// Ruta de prueba
router.get('/', (req, res) => {
    res.send('Admin dashboard - Funcionando');
});

// Más rutas pueden ir aquí...

module.exports = router;