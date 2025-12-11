const BusinessType = require('../models/BusinessType');
const Business = require('../models/Business');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Order = require('../models/Order');
const Address = require('../models/Address');
const User = require('../models/User');

module.exports = {
    showHome: async (req, res) => {
        try {
            const businessTypes = await BusinessType.find({ isActive: true });
            res.render('client/home', {
                title: 'Inicio',
                businessTypes,
                active: 'home'
            });
        } catch (error) {
            console.error(error);
            res.render('client/home', {
                title: 'Inicio',
                error: 'Error al cargar los tipos de comercio',
                active: 'home'
            });
        }
    },

    showBusinesses: async (req, res) => {
        try {
            const { typeId } = req.params;
            const { search } = req.query;
            
            let query = { 
                businessType: typeId,
                isActive: true 
            };
            
            if (search) {
                query.businessName = { $regex: search, $options: 'i' };
            }
            
            const businesses = await Business.find(query)
                .populate('businessType');
            
            const businessType = await BusinessType.findById(typeId);
            
            res.render('client/businesses', {
                title: businessType.name,
                businesses,
                businessType,
                search: search || '',
                count: businesses.length,
                active: 'home'
            });
        } catch (error) {
            console.error(error);
            res.redirect('/client?error=Error al cargar comercios');
        }
    },

    showProducts: async (req, res) => {
        try {
            const { businessId } = req.params;
            
            const business = await Business.findById(businessId)
                .populate('businessType');
            
            if (!business) {
                return res.redirect('/client?error=Comercio no encontrado');
            }
            
            // Obtener categorías con productos
            const categories = await Category.aggregate([
                { $match: { business: business._id } },
                {
                    $lookup: {
                        from: 'products',
                        localField: '_id',
                        foreignField: 'category',
                        as: 'products'
                    }
                },
                { $match: { 'products.isAvailable': true } }
            ]);
            
            res.render('client/products', {
                title: business.businessName,
                business,
                categories,
                active: 'home'
            });
        } catch (error) {
            console.error(error);
            res.redirect('/client?error=Error al cargar productos');
        }
    },

    showProfile: async (req, res) => {
        try {
            const user = await User.findById(req.session.user.id);
            res.render('client/profile', {
                title: 'Mi Perfil',
                user,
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
    },

    updateProfile: async (req, res) => {
        try {
            const { name, lastName, phone } = req.body;
            const userId = req.session.user.id;
            
            const user = await User.findByIdAndUpdate(userId, {
                name,
                lastName,
                phone
            }, { new: true });
            
            // Actualizar sesión
            req.session.user.name = name;
            req.session.user.lastName = lastName;
            
            res.render('client/profile', {
                title: 'Mi Perfil',
                user,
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
    },

    showOrders: async (req, res) => {
        try {
            const orders = await Order.find({ client: req.session.user.id })
                .populate('business')
                .sort({ createdAt: -1 });
            
            res.render('client/orders', {
                title: 'Mis Pedidos',
                orders,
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
    },

    showOrderDetail: async (req, res) => {
        try {
            const order = await Order.findById(req.params.id)
                .populate('business')
                .populate('address')
                .populate('products.product');
            
            if (!order) {
                return res.redirect('/client/orders?error=Pedido no encontrado');
            }
            
            res.render('client/order-detail', {
                title: 'Detalle del Pedido',
                order,
                active: 'orders'
            });
        } catch (error) {
            console.error(error);
            res.redirect('/client/orders?error=Error al cargar detalle del pedido');
        }
    }
};