const express = require('express');
const router = express.Router();
const Business = require('../models/Business');
const Category = require('../models/Category');
const Product = require('../models/Product');
const BusinessType = require('../models/BusinessType');

// Middleware para cliente
router.use((req, res, next) => {
    if (req.session.user && req.session.user.role === 'client') {
        next();
    } else {
        res.redirect('/login');
    }
});

// Home del cliente
router.get('/', async (req, res) => {
    try {
        const businessTypes = await BusinessType.find({ isActive: true }).lean();

        res.render('client/home', {
            title: 'Inicio Cliente',
            active: 'home',
            businessTypes
        });
    } catch (error) {
        console.error(error);
        res.render('client/home', {
            title: 'Inicio',
            error: 'Error al cargar la página',
            active: 'home',
            businessTypes: []
        });
    }
});

// Listado de comercios por tipo
router.get('/businesses/:typeId', async (req, res) => {
    try {
        const businesses = await Business.find({ businessType: req.params.typeId }).lean();

        res.render('client/businesses', {
            title: 'Comercios',
            businesses,
            active: 'home'
        });
    } catch (error) {
        console.error(error);
        res.redirect('/client?error=Error al cargar comercios');
    }
});

// Catálogo de productos de un comercio
router.get('/products/:businessId', async (req, res) => {
    try {
        const businessId = req.params.businessId;

        const business = await Business.findById(businessId).populate('businessType').lean();
        if (!business) {
            return res.status(404).render('errors/404', { message: 'Negocio no encontrado' });
        }

        const categories = await Category.find({ business: businessId }).lean();
        for (let category of categories) {
            const products = await Product.find({ category: category._id, isAvailable: true }).lean();
            category.products = products;
        }

        res.render('client/products', {
            title: 'Productos',
            business,
            categories,
            active: 'home'
        });
    } catch (error) {
        console.error('Error al cargar productos del negocio:', error);
        res.status(500).render('errors/500', { message: 'Ocurrió un error al cargar los productos' });
    }
});

// Perfil del cliente
router.get('/profile', async (req, res) => {
    try {
        res.render('client/profile', {
            title: 'Mi Perfil',
            user: req.session.user,
            active: 'profile'
        });
    } catch (error) {
        console.error(error);
        res.render('client/profile', {
            title: 'Mi Perfil',
            error: 'Error al cargar perfil',
            active: 'profile'
        });
    }
});

router.post('/profile', async (req, res) => {
    try {
        const { name, lastName, phone } = req.body;
        req.session.user.name = name;
        req.session.user.lastName = lastName;

        res.render('client/profile', {
            title: 'Mi Perfil',
            user: req.session.user,
            success_msg: 'Perfil actualizado exitosamente',
            active: 'profile'
        });
    } catch (error) {
        console.error(error);
        res.render('client/profile', {
            title: 'Mi Perfil',
            error: 'Error al actualizar perfil',
            active: 'profile'
        });
    }
});

// Pedidos del cliente
router.get('/orders', async (req, res) => {
    try {
        res.render('client/orders', {
            title: 'Mis Pedidos',
            orders: [],
            active: 'orders'
        });
    } catch (error) {
        console.error(error);
        res.render('client/orders', {
            title: 'Mis Pedidos',
            error: 'Error al cargar pedidos',
            active: 'orders'
        });
    }
});

router.get('/orders/:id', async (req, res) => {
    try {
        res.render('client/order-detail', {
            title: 'Detalle del Pedido',
            order: {
                orderNumber: 'ORD-000001',
                status: 'pending',
                total: 1500,
                createdAt: new Date(),
                business: { businessName: 'Comercio de prueba' }
            },
            active: 'orders'
        });
    } catch (error) {
        console.error(error);
        res.redirect('/client/orders?error=Error al cargar detalle del pedido');
    }
});

module.exports = router;