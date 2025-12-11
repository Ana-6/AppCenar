const User = require('../models/User');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const nodemailer = require('../config/mailer');

module.exports = {
    showLogin: (req, res) => {
        if (req.session.user) {
            return res.redirect('/' + req.session.user.role);
        }
        res.render('auth/login', { title: 'Login' });
    },

    login: async (req, res) => {
        try {
            const { email, password } = req.body;
            
            // Buscar usuario por email o username
            const user = await User.findOne({
                $or: [{ email: email }, { username: email }]
            });
            
            if (!user) {
                return res.render('auth/login', { 
                    title: 'Login',
                    error: 'Usuario no encontrado' 
                });
            }
            
            if (!user.isActive) {
                return res.render('auth/login', { 
                    title: 'Login',
                    error: 'Cuenta inactiva. Por favor active su cuenta o contacte al administrador.' 
                });
            }
            
            // Verificar contraseña
            const isMatch = await user.comparePassword(password);
            if (!isMatch) {
                return res.render('auth/login', { 
                    title: 'Login',
                    error: 'Contraseña incorrecta' 
                });
            }
            
            // Crear sesión
            req.session.user = {
                id: user._id,
                name: user.name,
                lastName: user.lastName,
                email: user.email,
                role: user.role,
                profilePhoto: user.profilePhoto
            };
            
            // Redireccionar según rol
            res.redirect('/' + user.role);
            
        } catch (error) {
            console.error(error);
            res.render('auth/login', { 
                title: 'Login',
                error: 'Error en el servidor' 
            });
        }
    },

    registerClient: async (req, res) => {
        try {
            const { name, lastName, email, phone, username, role, password, confirmPassword } = req.body;
            
            // Validaciones básicas
            if (password !== confirmPassword) {
                return res.render('auth/register', {
                    title: 'Registro',
                    error: 'Las contraseñas no coinciden'
                });
            }
            
            // Verificar si usuario ya existe
            const existingUser = await User.findOne({ 
                $or: [{ email }, { username }] 
            });
            
            if (existingUser) {
                return res.render('auth/register', {
                    title: 'Registro',
                    error: 'El email o usuario ya están registrados'
                });
            }
            
            // Crear usuario
            const user = new User({
                name,
                lastName,
                email,
                phone,
                username,
                role: role || 'client',
                password
            });
            
            // Generar token de activación
            const activationToken = user.generateActivationToken();
            await user.save();
            
            // Enviar email de activación (simulado por ahora)
            const activationLink = `${process.env.BASE_URL}/activate/${activationToken}`;
            console.log('Link de activación:', activationLink);
            
            req.session.success_msg = '¡Registro exitoso! Por favor revise su email para activar su cuenta.';
            res.redirect('/login');
            
        } catch (error) {
            console.error(error);
            res.render('auth/register', {
                title: 'Registro',
                error: 'Error al registrar usuario'
            });
        }
    },

    forgotPassword: async (req, res) => {
        try {
            const { email } = req.body;
            
            const user = await User.findOne({ email });
            if (!user) {
                return res.render('auth/forgot-password', {
                    title: 'Recuperar Contraseña',
                    error: 'Email no encontrado'
                });
            }
            
            // Generar token
            const resetToken = user.generateResetToken();
            await user.save();
            
            // Enviar email (simulado)
            const resetLink = `${process.env.BASE_URL}/reset-password/${resetToken}`;
            console.log('Link de reseteo:', resetLink);
            
            res.render('auth/forgot-password', {
                title: 'Recuperar Contraseña',
                success_msg: 'Se ha enviado un email con las instrucciones para resetear su contraseña.'
            });
            
        } catch (error) {
            console.error(error);
            res.render('auth/forgot-password', {
                title: 'Recuperar Contraseña',
                error: 'Error al procesar la solicitud'
            });
        }
    },

    logout: (req, res) => {
        req.session.destroy();
        res.redirect('/login');
    }
};