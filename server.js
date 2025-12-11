// server.js - Archivo de prueba simple
const express = require('express');
const session = require('express-session');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();

const app = express();

// Middleware básico
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public'));

// Configurar sesión
app.use(session({
    secret: process.env.SESSION_SECRET || 'appcenar_secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));

// Conectar a MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/appcenar', {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log('✅ MongoDB conectado'))
.catch(err => console.error('❌ Error MongoDB:', err));

// Ruta de prueba simple
app.get('/', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>AppCenar - Prueba</title>
            <style>
                body { font-family: Arial; padding: 40px; }
                .box { max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; }
                input { display: block; margin: 10px 0; padding: 10px; width: 100%; }
                button { padding: 10px 20px; background: #4CAF50; color: white; border: none; }
            </style>
        </head>
        <body>
            <div class="box">
                <h1>Prueba de conexión</h1>
                <p>Si ves esto, Express está funcionando.</p>
                <h3>Test Login</h3>
                <form action="/login-test" method="POST">
                    <input type="email" name="email" placeholder="Email" required>
                    <input type="password" name="password" placeholder="Password" required>
                    <button type="submit">Login Test</button>
                </form>
                <p><a href="/test-session">Test Session</a></p>
            </div>
        </body>
        </html>
    `);
});

// Ruta de test login
app.post('/login-test', (req, res) => {
    const { email, password } = req.body;
    
    // Usuarios de prueba
    if (email === 'admin@admin.com' && password === '123456') {
        req.session.user = {
            id: '1',
            name: 'Admin Test',
            email: email,
            role: 'admin'
        };
        return res.send(`
            <h1>Login exitoso como Admin!</h1>
            <p>Session: ${JSON.stringify(req.session.user)}</p>
            <a href="/">Volver</a>
        `);
    }
    
    if (email === 'cliente@test.com' && password === '123456') {
        req.session.user = {
            id: '2',
            name: 'Cliente Test',
            email: email,
            role: 'client'
        };
        return res.send(`
            <h1>Login exitoso como Cliente!</h1>
            <p>Session: ${JSON.stringify(req.session.user)}</p>
            <a href="/">Volver</a>
        `);
    }
    
    res.send('<h1>Credenciales incorrectas</h1><a href="/">Volver</a>');
});

// Test de sesión
app.get('/test-session', (req, res) => {
    res.send(`
        <h1>Test Session</h1>
        <p>Session ID: ${req.sessionID}</p>
        <p>User: ${JSON.stringify(req.session.user)}</p>
        <a href="/">Volver</a>
    `);
});

// Puerto
const PORT = process.env.PORT || 3003;
app.listen(PORT, () => {
    console.log(`🚀 Servidor funcionando en: http://localhost:${PORT}`);
});