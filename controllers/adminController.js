const User = require('../models/User');
const Business = require('../models/Business');
const Order = require('../models/Order');
const BusinessType = require('../models/BusinessType');
const Product = require('../models/Product');

module.exports = {
    showDashboard: async (req, res) => {
        try {
            // Obtener estadísticas
            const [
                totalOrders,
                todayOrders,
                activeBusinesses,
                inactiveBusinesses,
                activeClients,
                inactiveClients,
                activeDeliveries,
                inactiveDeliveries,
                totalProducts,
                recentOrders
            ] = await Promise.all([
                Order.countDocuments(),
                Order.countDocuments({
                    createdAt: { 
                        $gte: new Date(new Date().setHours(0,0,0,0)) 
                    }
                }),
                Business.countDocuments({ isActive: true }),
                Business.countDocuments({ isActive: false }),
                User.countDocuments({ role: 'client', isActive: true }),
                User.countDocuments({ role: 'client', isActive: false }),
                User.countDocuments({ role: 'delivery', isActive: true }),
                User.countDocuments({ role: 'delivery', isActive: false }),
                Product.countDocuments(),
                Order.find()
                    .populate('client', 'name email')
                    .populate('business', 'businessName')
                    .sort({ createdAt: -1 })
                    .limit(5)
            ]);
            
            res.render('admin/dashboard', {
                title: 'Dashboard Admin',
                stats: {
                    totalOrders,
                    todayOrders,
                    activeBusinesses,
                    inactiveBusinesses,
                    activeClients,
                    inactiveClients,
                    activeDeliveries,
                    inactiveDeliveries,
                    totalProducts
                },
                recentOrders,
                currentDate: new Date()
            });
        } catch (error) {
            console.error(error);
            res.render('admin/dashboard', {
                title: 'Dashboard Admin',
                error: 'Error al cargar estadísticas',
                stats: {},
                recentOrders: [],
                currentDate: new Date()
            });
        }
    },

    showClients: async (req, res) => {
        try {
            const clients = await User.find({ role: 'client' })
                .select('name lastName email phone isActive createdAt')
                .sort({ createdAt: -1 });
            
            res.render('admin/clients', {
                title: 'Gestión de Clientes',
                clients
            });
        } catch (error) {
            console.error(error);
            res.render('admin/clients', {
                title: 'Gestión de Clientes',
                error: 'Error al cargar clientes',
                clients: []
            });
        }
    },

    showDeliveries: async (req, res) => {
        try {
            const deliveries = await User.find({ role: 'delivery' })
                .select('name lastName email phone isActive createdAt')
                .sort({ createdAt: -1 });
            
            res.render('admin/deliveries', {
                title: 'Gestión de Deliveries',
                deliveries
            });
        } catch (error) {
            console.error(error);
            res.render('admin/deliveries', {
                title: 'Gestión de Deliveries',
                error: 'Error al cargar deliveries',
                deliveries: []
            });
        }
    },

    showBusinesses: async (req, res) => {
        try {
            const businesses = await Business.find()
                .populate('businessType')
                .populate('user', 'name email')
                .sort({ createdAt: -1 });
            
            res.render('admin/businesses', {
                title: 'Gestión de Comercios',
                businesses
            });
        } catch (error) {
            console.error(error);
            res.render('admin/businesses', {
                title: 'Gestión de Comercios',
                error: 'Error al cargar comercios',
                businesses: []
            });
        }
    },

    toggleUserStatus: async (req, res) => {
        try {
            const { id } = req.params;
            const user = await User.findById(id);
            
            if (!user) {
                req.session.error_msg = 'Usuario no encontrado';
                return res.redirect('back');
            }
            
            user.isActive = !user.isActive;
            await user.save();
            
            req.session.success_msg = `Usuario ${user.isActive ? 'activado' : 'desactivado'} exitosamente`;
            res.redirect('back');
        } catch (error) {
            console.error(error);
            req.session.error_msg = 'Error al cambiar estado del usuario';
            res.redirect('back');
        }
    },

    toggleBusinessStatus: async (req, res) => {
        try {
            const { id } = req.params;
            const business = await Business.findById(id);
            
            if (!business) {
                req.session.error_msg = 'Comercio no encontrado';
                return res.redirect('back');
            }
            
            business.isActive = !business.isActive;
            await business.save();
            
            req.session.success_msg = `Comercio ${business.isActive ? 'activado' : 'desactivado'} exitosamente`;
            res.redirect('back');
        } catch (error) {
            console.error(error);
            req.session.error_msg = 'Error al cambiar estado del comercio';
            res.redirect('back');
        }
    },

    showBusinessTypes: async (req, res) => {
        try {
            const businessTypes = await BusinessType.find()
                .populate({
                    path: 'businessCount',
                    select: '_id',
                    match: { isActive: true }
                })
                .sort({ name: 1 });
            
            // Contar comercios por tipo
            for (let type of businessTypes) {
                const count = await Business.countDocuments({ 
                    businessType: type._id,
                    isActive: true 
                });
                type.businessCount = count;
            }
            
            res.render('admin/business-types', {
                title: 'Tipos de Comercio',
                businessTypes
            });
        } catch (error) {
            console.error(error);
            res.render('admin/business-types', {
                title: 'Tipos de Comercio',
                error: 'Error al cargar tipos de comercio',
                businessTypes: []
            });
        }
    },

    createBusinessType: async (req, res) => {
        try {
            const { name, description } = req.body;
            
            const businessType = new BusinessType({
                name,
                description,
                icon: req.file ? req.file.filename : 'default-icon.png'
            });
            
            await businessType.save();
            
            req.session.success_msg = 'Tipo de comercio creado exitosamente';
            res.redirect('/admin/business-types');
        } catch (error) {
            console.error(error);
            req.session.error_msg = 'Error al crear tipo de comercio';
            res.redirect('/admin/business-types');
        }
    },

    showConfig: async (req, res) => {
        try {
            // Aquí obtendrías la configuración de la base de datos
            // Por ahora, datos de ejemplo
            const config = {
                itbis: 18,
                appName: 'AppCenar',
                currency: 'DOP'
            };
            
            res.render('admin/config', {
                title: 'Configuración del Sistema',
                config
            });
        } catch (error) {
            console.error(error);
            res.render('admin/config', {
                title: 'Configuración del Sistema',
                error: 'Error al cargar configuración'
            });
        }
    },

    updateConfig: async (req, res) => {
        try {
            const { itbis } = req.body;
            
            // Aquí actualizarías la configuración en la base de datos
            console.log('ITBIS actualizado a:', itbis);
            
            req.session.success_msg = 'Configuración actualizada exitosamente';
            res.redirect('/admin/config');
        } catch (error) {
            console.error(error);
            req.session.error_msg = 'Error al actualizar configuración';
            res.redirect('/admin/config');
        }
    },

    showAdmins: async (req, res) => {
        try {
            const admins = await User.find({ role: 'admin' })
                .select('name lastName email username isActive createdAt')
                .sort({ createdAt: -1 });
            
            res.render('admin/admins', {
                title: 'Administradores',
                admins
            });
        } catch (error) {
            console.error(error);
            res.render('admin/admins', {
                title: 'Administradores',
                error: 'Error al cargar administradores',
                admins: []
            });
        }
    },

    createAdmin: async (req, res) => {
        try {
            const { name, lastName, email, username, password, confirmPassword } = req.body;
            
            if (password !== confirmPassword) {
                req.session.error_msg = 'Las contraseñas no coinciden';
                return res.redirect('/admin/admins');
            }
            
            const adminExists = await User.findOne({ 
                $or: [{ email }, { username }] 
            });
            
            if (adminExists) {
                req.session.error_msg = 'El email o usuario ya está registrado';
                return res.redirect('/admin/admins');
            }
            
            const admin = new User({
                name,
                lastName,
                email,
                username,
                password,
                role: 'admin',
                isActive: true
            });
            
            await admin.save();
            
            req.session.success_msg = 'Administrador creado exitosamente';
            res.redirect('/admin/admins');
        } catch (error) {
            console.error(error);
            req.session.error_msg = 'Error al crear administrador';
            res.redirect('/admin/admins');
        }
    }
};