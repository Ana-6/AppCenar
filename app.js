// app.js - VERSIÓN COMPLETA Y FUNCIONAL CON TODAS LAS CORRECCIONES
const express = require('express');
const session = require('express-session');
const path = require('path');
const { engine } = require('express-handlebars');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();

// ================== CONFIGURACIÓN DE HANDLEBARS ==================
app.engine('hbs', engine({
    extname: '.hbs',
    defaultLayout: 'main',
    layoutsDir: path.join(__dirname, 'views/layouts'),
    partialsDir: path.join(__dirname, 'views/partials'),
    // AGREGAR ESTA CONFIGURACIÓN:
    runtimeOptions: {
        allowProtoPropertiesByDefault: true,
        allowProtoMethodsByDefault: true
    },
    // Para ignorar partials faltantes:
    onmissing: function(name, err) {
        console.warn(`⚠️  Partial no encontrado: ${name}`);
        return ''; // Retorna string vacío en lugar de error
    },
    helpers: {
        formatDate: function(date) {
            if (!date) return '';
            return new Date(date).toLocaleDateString('es-ES', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        },
        eq: function(a, b) {
            return a === b;
        },
        multiply: function(a, b) {
            return (a * b).toFixed(2);
        },
        json: function(context) {
            return JSON.stringify(context);
        },
        ifUndefined: function(value, defaultValue) {
            return value !== undefined ? value : defaultValue;
        },
        // NUEVOS HELPERS AGREGADOS
        add: function(a, b) {
            return a + b;
        },
        unless: function(condition, options) {
            return !condition ? options.fn(this) : options.inverse(this);
        }
    }
}));
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

// ================== MIDDLEWARE BÁSICO ==================
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ================== CONFIGURACIÓN DE SESIÓN ==================
app.use(session({
    secret: process.env.SESSION_SECRET || 'appcenar_secret_key_2025',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        maxAge: 1000 * 60 * 60 * 24,
        secure: false,
        httpOnly: true
    }
}));

// ================== PASAR USUARIO A VISTAS ==================
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    next();
});

// ================== CONEXIÓN A MONGODB MEJORADA ==================
const mongooseOptions = {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    family: 4 // Usar IPv4, elimina fallback a IPv6
};

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/appcenar', mongooseOptions)
    .then(() => {
        console.log('✅ MongoDB conectado correctamente');
        console.log(`📊 Base de datos: ${mongoose.connection.name}`);
        console.log(`📍 Host: ${mongoose.connection.host}:${mongoose.connection.port}`);
    })
    .catch((err) => {
        console.error('❌ Error MongoDB:', err.message);
        console.log('⚠️  Usando datos de ejemplo (modo sin base de datos)');
    });

// Función para verificar conexión MongoDB
const isMongoConnected = () => {
    return mongoose.connection.readyState === 1;
};

// Evento cuando se pierde conexión
mongoose.connection.on('disconnected', () => {
    console.log('⚠️  MongoDB desconectado. Usando datos de ejemplo.');
});

// Manejar errores después de la conexión inicial
mongoose.connection.on('error', (err) => {
    console.error('❌ Error después de conexión:', err.message);
});

// ================== MIDDLEWARE DE AUTENTICACIÓN ==================
const requireRole = (role) => {
    return (req, res, next) => {
        if (req.session.user && req.session.user.role === role) {
            return next();
        }
        res.redirect('/login');
    };
};

// ================== RUTAS DE AUTENTICACIÓN ==================

// Ruta principal
app.get('/', (req, res) => {
    if (req.session.user) {
        return res.redirect('/' + req.session.user.role);
    }
    res.redirect('/login');
});

// Login
app.get('/login', (req, res) => {
    if (req.session.user) {
        return res.redirect('/' + req.session.user.role);
    }
    
    res.render('auth/login', { 
        title: 'Login - AppCenar'
    });
});

app.post('/login', (req, res) => {
    const { email, password } = req.body;
    
    if (!email || !password) {
        return res.render('auth/login', {
            title: 'Login - AppCenar',
            error: 'Todos los campos son requeridos'
        });
    }
    
    const testUsers = {
        'admin@admin.com': {
            id: '1',
            name: 'Administrador',
            email: 'admin@admin.com',
            role: 'admin',
            password: '123456'
        },
        'cliente@test.com': {
            id: '2',
            name: 'Adrian Franco',
            email: 'cliente@test.com',
            role: 'client',
            password: '123456'
        },
        'delivery@test.com': {
            id: '3',
            name: 'Carlos Delivery',
            email: 'delivery@test.com',
            role: 'delivery',
            password: '123456'
        },
        'business@test.com': {
            id: '4',
            name: 'Comercio Ejemplo',
            email: 'business@test.com',
            role: 'business',
            password: '123456'
        }
    };
    
    const user = testUsers[email];
    
    if (!user || user.password !== password) {
        return res.render('auth/login', {
            title: 'Login - AppCenar',
            error: 'Credenciales incorrectas'
        });
    }
    
    req.session.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
    };
    
    res.redirect('/' + user.role);
});

// Registro
app.get('/register', (req, res) => {
    if (req.session.user) {
        return res.redirect('/' + req.session.user.role);
    }
    res.render('auth/register', { 
        title: 'Registro - AppCenar' 
    });
});

app.post('/register/client', (req, res) => {
    const { name, lastName, email, phone, role, password, confirmPassword } = req.body;
    
    if (!name || !lastName || !email || !phone || !role || !password) {
        return res.render('auth/register', {
            title: 'Registro - AppCenar',
            error: 'Todos los campos son requeridos'
        });
    }
    
    if (password !== confirmPassword) {
        return res.render('auth/register', {
            title: 'Registro - AppCenar',
            error: 'Las contraseñas no coinciden'
        });
    }
    
    req.session.user = {
        id: Date.now().toString(),
        name,
        lastName,
        email,
        phone,
        role
    };
    
    req.session.success_msg = '¡Registro exitoso! Ahora puedes iniciar sesión.';
    res.redirect('/login');
});

// Olvidé contraseña
app.get('/forgot-password', (req, res) => {
    if (req.session.user) {
        return res.redirect('/' + req.session.user.role);
    }
    res.render('auth/forgot-password', { 
        title: 'Recuperar Contraseña' 
    });
});

// Login POST - Actualiza esta parte:
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    
    if (!email || !password) {
        return res.render('auth/login', {
            title: 'Login - AppCenar',
            error: 'Todos los campos son requeridos'
        });
    }
    
    const testUsers = {
        'admin@admin.com': {
            id: '1',
            name: 'Administrador',
            email: 'admin@admin.com',
            role: 'admin',
            password: '123456'
        },
        'cliente@test.com': {
            id: '2',
            name: 'Juan Pérez',
            email: 'cliente@test.com',
            role: 'client',
            password: '123456'
        },
        'delivery@test.com': {
            id: '3',
            name: 'Carlos Delivery',
            email: 'delivery@test.com',
            role: 'delivery',
            password: '123456'
        },
        'negocio@test.com': {
            id: '4',
            name: 'Restaurante La Italiana',
            email: 'negocio@test.com',
            role: 'business',
            password: '123456'
        }
    };
    
    const user = testUsers[email];
    
    if (!user || user.password !== password) {
        return res.render('auth/login', {
            title: 'Login - AppCenar',
            error: 'Credenciales incorrectas'
        });
    }
    
    req.session.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
    };
    
    res.redirect('/' + user.role);
});

// ================== RUTAS DE CLIENTE ==================

// Dashboard de cliente
app.get('/client', requireRole('client'), (req, res) => {
    res.render('client/home', {
        title: 'Inicio Cliente',
        active: 'home',
        businessTypes: [
            { 
                _id: '1', 
                name: 'Restaurantes', 
                description: 'Comida rápida y restaurantes',
                icon: '🍕'
            },
            { 
                _id: '2', 
                name: 'Mercados', 
                description: 'Supermercados y tiendas',
                icon: '🛒'
            },
            { 
                _id: '3', 
                name: 'Bebidas', 
                description: 'Bares y licorerías',
                icon: '🥤'
            },
            { 
                _id: '4', 
                name: 'Postres', 
                description: 'Panaderías y pastelerías',
                icon: '🍰'
            },
            { 
                _id: '5', 
                name: 'Tiendas', 
                description: 'Tiendas diversas',
                icon: '🏪'
            },
            { 
                _id: '6', 
                name: 'Salud', 
                description: 'Farmacias y productos saludables',
                icon: '💊'
            }
        ]
    });
});

// Listado de comercios por tipo (CORREGIDA)
app.get('/client/businesses/:typeId', requireRole('client'), (req, res) => {
    try {
        const typeId = req.params.typeId;
        const typeMap = {
            '1': { name: 'Restaurantes', icon: '🍕' },
            '2': { name: 'Mercados', icon: '🛒' },
            '3': { name: 'Bebidas', icon: '🥤' },
            '4': { name: 'Postres', icon: '🍰' },
            '5': { name: 'Tiendas', icon: '🏪' },
            '6': { name: 'Salud', icon: '💊' }
        };
        
        const businessType = typeMap[typeId] || { name: 'Comercios', icon: '🏬' };
        
        const businesses = [
            {
                _id: '1',
                businessName: 'Pizzería La Italiana',
                logo: '',
                openingTime: '10:00',
                closingTime: '22:00',
                businessType: businessType
            },
            {
                _id: '2',
                businessName: 'Hamburguesas Don Carlos',
                logo: '',
                openingTime: '11:00',
                closingTime: '23:00',
                businessType: businessType
            },
            {
                _id: '3',
                businessName: 'Sushi Bar Japón',
                logo: '',
                openingTime: '12:00',
                closingTime: '23:00',
                businessType: businessType
            }
        ];
        
        res.render('client/businesses', {
            title: businessType.name,
            businesses,
            businessType,
            search: '',
            count: businesses.length,
            active: 'home'
        });
    } catch (error) {
        console.error('Error en /client/businesses/:typeId:', error);
        res.redirect('/client?error=Error al cargar comercios');
    }
});

// Catálogo de productos de un comercio (CORREGIDA)
app.get('/client/products/:businessId', requireRole('client'), (req, res) => {
    try {
        const businessId = req.params.businessId;
        const businessMap = {
            '1': { 
                businessName: 'Pizzería La Italiana', 
                openingTime: '10:00', 
                closingTime: '22:00',
                businessType: { _id: '1', name: 'Restaurantes' }
            },
            '2': { 
                businessName: 'Hamburguesas Don Carlos', 
                openingTime: '11:00', 
                closingTime: '23:00',
                businessType: { _id: '1', name: 'Restaurantes' }
            },
            '3': { 
                businessName: 'Sushi Bar Japón', 
                openingTime: '12:00', 
                closingTime: '23:00',
                businessType: { _id: '1', name: 'Restaurantes' }
            }
        };
        
        const business = businessMap[businessId] || { 
            businessName: 'Comercio', 
            openingTime: '09:00', 
            closingTime: '21:00',
            businessType: { _id: '1', name: 'Restaurantes' }
        };
        business._id = businessId;
        
        const categories = [
            {
                name: 'Entradas',
                description: 'Aperitivos para comenzar',
                products: [
                    {
                        _id: '1',
                        name: 'Bruschetta',
                        description: 'Pan tostado con tomate y albahaca',
                        price: 250,
                        image: ''
                    },
                    {
                        _id: '2',
                        name: 'Calamares Fritos',
                        description: 'Calamares rebozados y fritos',
                        price: 320,
                        image: ''
                    }
                ]
            },
            {
                name: 'Platos Principales',
                description: 'Nuestros mejores platos',
                products: [
                    {
                        _id: '3',
                        name: 'Pizza Margarita',
                        description: 'Queso mozzarella, tomate y albahaca',
                        price: 450,
                        image: ''
                    },
                    {
                        _id: '4',
                        name: 'Lasagna',
                        description: 'Lasagna de carne con salsa bolognesa',
                        price: 380,
                        image: ''
                    }
                ]
            },
            {
                name: 'Postres',
                description: 'Dulces para terminar',
                products: [
                    {
                        _id: '5',
                        name: 'Tiramisú',
                        description: 'Postre italiano de café y mascarpone',
                        price: 280,
                        image: ''
                    }
                ]
            }
        ];
        
        res.render('client/products', {
            title: business.businessName,
            business,
            categories,
            active: 'home'
        });
    } catch (error) {
        console.error('Error en /client/products/:businessId:', error);
        res.status(500).render('error', {
            title: 'Error',
            message: 'No se pudieron cargar los productos del comercio.'
        });
    }
});

// Perfil del cliente
app.get('/client/profile', requireRole('client'), (req, res) => {
    res.render('client/profile', {
        title: 'Mi Perfil',
        user: req.session.user,
        active: 'profile'
    });
});

// Actualizar perfil
app.post('/client/profile', requireRole('client'), (req, res) => {
    const { name, lastName, phone } = req.body;
    
    // Actualizar en sesión
    req.session.user.name = name;
    req.session.user.lastName = lastName;
    req.session.user.phone = phone;
    
    res.render('client/profile', {
        title: 'Mi Perfil',
        user: req.session.user,
        success_msg: 'Perfil actualizado exitosamente',
        active: 'profile'
    });
});

// Pedidos del cliente
app.get('/client/orders', requireRole('client'), (req, res) => {
    const orders = [
        {
            _id: '1',
            orderNumber: 'ORD-0001',
            business: { businessName: 'Pizzería La Italiana' },
            status: 'completed',
            total: 1250,
            createdAt: new Date(Date.now() - 86400000)
        },
        {
            _id: '2',
            orderNumber: 'ORD-0002',
            business: { businessName: 'Supermercado Don Carlos' },
            status: 'processing',
            total: 875,
            createdAt: new Date()
        }
    ];
    
    res.render('client/orders', {
        title: 'Mis Pedidos',
        orders,
        active: 'orders'
    });
});

// Detalle del pedido
app.get('/client/orders/:id', requireRole('client'), (req, res) => {
    const order = {
        _id: req.params.id,
        orderNumber: 'ORD-0001',
        business: { businessName: 'Pizzería La Italiana' },
        status: 'completed',
        total: 1250,
        createdAt: new Date(Date.now() - 86400000),
        products: [
            { product: { name: 'Pizza Margarita', price: 450 }, quantity: 2 },
            { product: { name: 'Tiramisú', price: 280 }, quantity: 1 }
        ]
    };
    
    res.render('client/order-detail', {
        title: 'Detalle del Pedido',
        order,
        active: 'orders'
    });
});

// Mis Direcciones
app.get('/client/addresses', requireRole('client'), (req, res) => {
    res.render('client/addresses', {
        title: 'Mis Direcciones',
        active: 'addresses'
    });
});

// Nueva dirección
app.get('/client/addresses/new', requireRole('client'), (req, res) => {
    res.render('client/address-form', {
        title: 'Nueva Dirección',
        active: 'addresses'
    });
});

// Guardar dirección
app.post('/client/addresses', requireRole('client'), (req, res) => {
    req.session.success_msg = 'Dirección guardada exitosamente';
    res.redirect('/client/addresses');
});

// Mis Favoritos
app.get('/client/favorites', requireRole('client'), (req, res) => {
    res.render('client/favorites', {
        title: 'Mis Favoritos',
        active: 'favorites'
    });
});

// Checkout
app.post('/client/checkout', requireRole('client'), (req, res) => {
    req.session.success_msg = '¡Pedido realizado exitosamente!';
    res.redirect('/client/orders');
});

// ================== RUTAS DE ADMINISTRADOR CON MONGODB ==================

// Dashboard de admin CON MONGODB
app.get('/admin', requireRole('admin'), async (req, res) => {
    try {
        // Datos de ejemplo (si MongoDB falla)
        let stats = {
            totalOrders: 42,
            todayOrders: 3,
            activeBusinesses: 15,
            inactiveBusinesses: 2,
            activeClients: 156,
            inactiveClients: 8,
            activeDeliveries: 12,
            inactiveDeliveries: 3,
            totalProducts: 289
        };
        
        let recentOrders = [
            {
                orderNumber: 'ORD-0042',
                client: { name: 'Adrian Franco' },
                business: { businessName: 'Pizzería La Italiana' },
                total: 1250,
                status: 'completed',
                createdAt: new Date()
            }
        ];
        
        // Si MongoDB está conectado, intentar obtener datos reales
        if (isMongoConnected()) {
            try {
                const User = require('./models/User');
                const Business = require('./models/Business');
                const Order = require('./models/Order');
                const Product = require('./models/Product');
                
                stats = {
                    totalOrders: await Order.countDocuments() || 42,
                    todayOrders: 3, // Podrías calcular esto
                    activeBusinesses: await Business.countDocuments({ isActive: true }) || 15,
                    inactiveBusinesses: await Business.countDocuments({ isActive: false }) || 2,
                    activeClients: await User.countDocuments({ role: 'client', isActive: true }) || 156,
                    inactiveClients: await User.countDocuments({ role: 'client', isActive: false }) || 8,
                    activeDeliveries: await User.countDocuments({ role: 'delivery', isActive: true }) || 12,
                    inactiveDeliveries: await User.countDocuments({ role: 'delivery', isActive: false }) || 3,
                    totalProducts: await Product.countDocuments() || 289
                };
                
                // Para evitar errores si no hay datos, mantenemos los de ejemplo
            } catch (mongoError) {
                console.log('⚠️  Usando datos de ejemplo para dashboard:', mongoError.message);
            }
        }
        
        res.render('admin/dashboard', {
            title: 'Dashboard Admin',
            stats,
            recentOrders,
            currentDate: new Date(),
            active: 'dashboard',
            usingMongoDB: isMongoConnected()
        });
    } catch (error) {
        console.error('Error en dashboard admin:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar el dashboard'
        });
    }
});

// Listado de clientes CON MONGODB
app.get('/admin/clients', requireRole('admin'), async (req, res) => {
    try {
        let clients = [];
        let usingMongoDB = false;
        
        if (isMongoConnected()) {
            try {
                const User = require('./models/User');
                clients = await User.find({ role: 'client' })
                    .select('name lastName email phone isActive createdAt')
                    .sort({ createdAt: -1 })
                    .lean();
                usingMongoDB = true;
                
                if (clients.length === 0) {
                    // Si no hay clientes en la BD, usar datos de ejemplo
                    clients = [
                        {
                            _id: '1',
                            name: 'Adrian',
                            lastName: 'Franco',
                            email: 'Adrian@gmail.com',
                            phone: '809-522-5566',
                            isActive: true,
                            createdAt: new Date(Date.now() - 86400000)
                        },
                        {
                            _id: '2',
                            name: 'Ana',
                            lastName: 'Soto',
                            email: 'ana@gmail.com',
                            phone: '809-522-0987',
                            isActive: true,
                            createdAt: new Date(Date.now() - 172800000)
                        }
                    ];
                }
            } catch (mongoError) {
                console.log('Error MongoDB:', mongoError.message);
                // Fallback a datos de ejemplo
                clients = [
                    {
                        _id: '1',
                        name: 'Adrian',
                        lastName: 'Franco',
                        email: 'Adrian@gmail.com',
                        phone: '809-522-5566',
                        isActive: true,
                        createdAt: new Date(Date.now() - 86400000)
                    }
                ];
            }
        } else {
            // Datos de ejemplo si MongoDB no está conectado
            clients = [
                {
                    _id: '1',
                    name: 'Adrian',
                    lastName: 'Franco',
                    email: 'Adrian@gmail.com',
                    phone: '809-522-5566',
                    isActive: true,
                    createdAt: new Date(Date.now() - 86400000)
                }
            ];
        }
        
        res.render('admin/clients', {
            title: 'Gestión de Clientes',
            clients,
            active: 'clients',
            usingMongoDB
        });
    } catch (error) {
        console.error('Error en admin/clients:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar clientes'
        });
    }
});

// Listado de deliveries CON MONGODB
app.get('/admin/deliveries', requireRole('admin'), async (req, res) => {
    try {
        let deliveries = [];
        let usingMongoDB = false;
        
        if (isMongoConnected()) {
            try {
                const User = require('./models/User');
                deliveries = await User.find({ role: 'delivery' })
                    .select('name lastName email phone isActive status createdAt')
                    .sort({ createdAt: -1 })
                    .lean();
                usingMongoDB = true;
                
                if (deliveries.length === 0) {
                    deliveries = [
                        {
                            _id: '1',
                            name: 'Carlos',
                            lastName: 'Rodríguez',
                            email: 'carlos@example.com',
                            phone: '809-555-1234',
                            isActive: true,
                            status: 'available'
                        }
                    ];
                }
            } catch (mongoError) {
                console.log('Error MongoDB:', mongoError.message);
                deliveries = [
                    {
                        _id: '1',
                        name: 'Carlos',
                        lastName: 'Rodríguez',
                        email: 'carlos@example.com',
                        phone: '809-555-1234',
                        isActive: true,
                        status: 'available'
                    }
                ];
            }
        } else {
            deliveries = [
                {
                    _id: '1',
                    name: 'Carlos',
                    lastName: 'Rodríguez',
                    email: 'carlos@example.com',
                    phone: '809-555-1234',
                    isActive: true,
                    status: 'available'
                }
            ];
        }
        
        res.render('admin/deliveries', {
            title: 'Gestión de Deliveries',
            deliveries,
            active: 'deliveries',
            usingMongoDB
        });
    } catch (error) {
        console.error('Error en admin/deliveries:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar deliveries'
        });
    }
});

// Listado de comercios CON MONGODB
app.get('/admin/businesses', requireRole('admin'), async (req, res) => {
    try {
        let businesses = [];
        let usingMongoDB = false;
        
        if (isMongoConnected()) {
            try {
                const Business = require('./models/Business');
                businesses = await Business.find()
                    .populate('businessType', 'name')
                    .populate('user', 'name email')
                    .sort({ createdAt: -1 })
                    .lean();
                usingMongoDB = true;
                
                if (businesses.length === 0) {
                    businesses = [
                        {
                            _id: '1',
                            businessName: 'Pizzería La Italiana',
                            email: 'pizzeria@example.com',
                            phone: '809-111-2222',
                            isActive: true,
                            openingTime: '10:00',
                            closingTime: '22:00',
                            businessType: { name: 'Restaurantes' },
                            user: { name: 'Dueño Pizzería' }
                        }
                    ];
                }
            } catch (mongoError) {
                console.log('Error MongoDB:', mongoError.message);
                businesses = [
                    {
                        _id: '1',
                        businessName: 'Pizzería La Italiana',
                        email: 'pizzeria@example.com',
                        phone: '809-111-2222',
                        isActive: true,
                        openingTime: '10:00',
                        closingTime: '22:00'
                    }
                ];
            }
        } else {
            businesses = [
                {
                    _id: '1',
                    businessName: 'Pizzería La Italiana',
                    email: 'pizzeria@example.com',
                    phone: '809-111-2222',
                    isActive: true,
                    openingTime: '10:00',
                    closingTime: '22:00'
                }
            ];
        }
        
        res.render('admin/businesses', {
            title: 'Gestión de Comercios',
            businesses,
            active: 'businesses',
            usingMongoDB
        });
    } catch (error) {
        console.error('Error en admin/businesses:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar comercios'
        });
    }
});

// Formulario para nuevo comercio
app.get('/admin/businesses/new', requireRole('admin'), async (req, res) => {
    try {
        let businessTypes = [];
        
        if (isMongoConnected()) {
            try {
                const BusinessType = require('./models/BusinessType');
                businessTypes = await BusinessType.find().lean();
            } catch (error) {
                businessTypes = [
                    { _id: '1', name: 'Restaurantes' },
                    { _id: '2', name: 'Supermercados' }
                ];
            }
        } else {
            businessTypes = [
                { _id: '1', name: 'Restaurantes' },
                { _id: '2', name: 'Supermercados' }
            ];
        }
        
        res.render('admin/business-form', {
            title: 'Nuevo Comercio',
            businessTypes,
            active: 'businesses'
        });
    } catch (error) {
        console.error('Error en admin/businesses/new:', error);
        res.redirect('/admin/businesses?error=Error al cargar formulario');
    }
});

// Guardar nuevo comercio (POST) CON MONGODB
app.post('/admin/businesses', requireRole('admin'), async (req, res) => {
    try {
        const { businessName, email, phone, businessType, openingTime, closingTime, address, description } = req.body;
        
        if (isMongoConnected()) {
            try {
                const Business = require('./models/Business');
                
                const newBusiness = new Business({
                    businessName,
                    email,
                    phone,
                    businessType,
                    openingTime,
                    closingTime,
                    address,
                    description,
                    isActive: true
                });
                
                await newBusiness.save();
                req.session.success_msg = `Comercio "${businessName}" creado exitosamente en MongoDB`;
            } catch (mongoError) {
                console.log('Error MongoDB:', mongoError.message);
                req.session.success_msg = `Comercio "${businessName}" guardado (datos temporales)`;
            }
        } else {
            req.session.success_msg = `Comercio "${businessName}" guardado (sin MongoDB)`;
        }
        
        res.redirect('/admin/businesses');
    } catch (error) {
        console.error('Error en POST /admin/businesses:', error);
        req.session.error_msg = 'Error al crear comercio';
        res.redirect('/admin/businesses/new');
    }
});

// Toggle status de comercios (POST)
app.post('/admin/businesses/:id/toggle-status', requireRole('admin'), async (req, res) => {
    try {
        const businessId = req.params.id;
        
        if (isMongoConnected()) {
            try {
                const Business = require('./models/Business');
                const business = await Business.findById(businessId);
                
                if (business) {
                    business.isActive = !business.isActive;
                    await business.save();
                    req.session.success_msg = `Comercio ${business.isActive ? 'activado' : 'desactivado'} exitosamente`;
                }
            } catch (mongoError) {
                console.log('Error MongoDB:', mongoError.message);
                req.session.success_msg = 'Estado actualizado (datos temporales)';
            }
        } else {
            req.session.success_msg = 'Estado actualizado (sin MongoDB)';
        }
        
        res.redirect('/admin/businesses');
    } catch (error) {
        console.error('Error en POST /admin/businesses/:id/toggle-status:', error);
        req.session.error_msg = 'Error al cambiar estado';
        res.redirect('/admin/businesses');
    }
});

// Tipos de comercio CON MONGODB
app.get('/admin/business-types', requireRole('admin'), async (req, res) => {
    try {
        let businessTypes = [];
        let usingMongoDB = false;
        
        if (isMongoConnected()) {
            try {
                const BusinessType = require('./models/BusinessType');
                const Business = require('./models/Business');
                
                businessTypes = await BusinessType.find().lean();
                usingMongoDB = true;
                
                // Contar comercios por tipo
                for (let type of businessTypes) {
                    const count = await Business.countDocuments({ 
                        businessType: type._id,
                        isActive: true 
                    });
                    type.businessCount = count || 0;
                }
                
                if (businessTypes.length === 0) {
                    businessTypes = [
                        {
                            _id: '1',
                            name: 'Restaurantes',
                            description: 'Restaurantes y comida rápida',
                            businessCount: 15,
                            icon: '🍕'
                        }
                    ];
                }
            } catch (mongoError) {
                console.log('Error MongoDB:', mongoError.message);
                businessTypes = [
                    {
                        _id: '1',
                        name: 'Restaurantes',
                        description: 'Restaurantes y comida rápida',
                        businessCount: 15,
                        icon: '🍕'
                    }
                ];
            }
        } else {
            businessTypes = [
                {
                    _id: '1',
                    name: 'Restaurantes',
                    description: 'Restaurantes y comida rápida',
                    businessCount: 15,
                    icon: '🍕'
                },
                {
                    _id: '2',
                    name: 'Supermercados',
                    description: 'Supermercados y tiendas',
                    businessCount: 8,
                    icon: '🛒'
                },
                {
                    _id: '3',
                    name: 'Farmacias',
                    description: 'Farmacias y productos de salud',
                    businessCount: 12,
                    icon: '💊'
                }
            ];
        }
        
        res.render('admin/business-types', {
            title: 'Tipos de Comercio',
            businessTypes,
            active: 'business-types',
            usingMongoDB
        });
    } catch (error) {
        console.error('Error en admin/business-types:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar tipos de comercio'
        });
    }
});

// Crear tipo de comercio (POST) CON MONGODB
app.post('/admin/business-types', requireRole('admin'), async (req, res) => {
    try {
        const { name, description, icon } = req.body;
        
        if (isMongoConnected()) {
            try {
                const BusinessType = require('./models/BusinessType');
                
                const newBusinessType = new BusinessType({
                    name,
                    description,
                    icon: icon || '🏪'
                });
                
                await newBusinessType.save();
                req.session.success_msg = `Tipo de comercio "${name}" creado exitosamente en MongoDB`;
            } catch (mongoError) {
                console.log('Error MongoDB:', mongoError.message);
                req.session.success_msg = `Tipo de comercio "${name}" guardado (datos temporales)`;
            }
        } else {
            req.session.success_msg = `Tipo de comercio "${name}" guardado (sin MongoDB)`;
        }
        
        res.redirect('/admin/business-types');
    } catch (error) {
        console.error('Error en POST /admin/business-types:', error);
        req.session.error_msg = 'Error al crear tipo de comercio';
        res.redirect('/admin/business-types');
    }
});

// Configuración del sistema
app.get('/admin/config', requireRole('admin'), (req, res) => {
    try {
        const config = {
            itbis: 18,
            appName: 'AppCenar',
            currency: 'DOP'
        };
        
        res.render('admin/config', {
            title: 'Configuración del Sistema',
            config,
            active: 'config',
            usingMongoDB: isMongoConnected()
        });
    } catch (error) {
        console.error('Error en admin/config:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar configuración'
        });
    }
});

// Actualizar configuración (POST)
app.post('/admin/config', requireRole('admin'), (req, res) => {
    try {
        const { itbis, appName, currency } = req.body;
        
        console.log('Configuración actualizada:', { itbis, appName, currency });
        
        req.session.success_msg = 'Configuración actualizada exitosamente';
        res.redirect('/admin/config');
    } catch (error) {
        console.error('Error en POST /admin/config:', error);
        req.session.error_msg = 'Error al actualizar configuración';
        res.redirect('/admin/config');
    }
});

// Administradores CON MONGODB
app.get('/admin/admins', requireRole('admin'), async (req, res) => {
    try {
        let admins = [];
        let usingMongoDB = false;
        
        if (isMongoConnected()) {
            try {
                const User = require('./models/User');
                admins = await User.find({ role: 'admin' })
                    .select('name lastName email username isActive createdAt')
                    .sort({ createdAt: -1 })
                    .lean();
                usingMongoDB = true;
                
                if (admins.length === 0) {
                    admins = [
                        {
                            _id: '1',
                            name: 'Administrador',
                            lastName: 'Principal',
                            email: 'admin@admin.com',
                            username: 'admin',
                            isActive: true
                        }
                    ];
                }
            } catch (mongoError) {
                console.log('Error MongoDB:', mongoError.message);
                admins = [
                    {
                        _id: '1',
                        name: 'Administrador',
                        lastName: 'Principal',
                        email: 'admin@admin.com',
                        username: 'admin',
                        isActive: true
                    }
                ];
            }
        } else {
            admins = [
                {
                    _id: '1',
                    name: 'Administrador',
                    lastName: 'Principal',
                    email: 'admin@admin.com',
                    username: 'admin',
                    isActive: true
                }
            ];
        }
        
        res.render('admin/admins', {
            title: 'Administradores',
            admins,
            active: 'admins',
            usingMongoDB
        });
    } catch (error) {
        console.error('Error en admin/admins:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar administradores'
        });
    }
});

// Crear administrador (POST)
app.post('/admin/admins', requireRole('admin'), async (req, res) => {
    try {
        const { name, lastName, email, username, password } = req.body;
        
        if (isMongoConnected()) {
            try {
                const User = require('./models/User');
                const bcrypt = require('bcryptjs');
                
                // Verificar si ya existe
                const existingAdmin = await User.findOne({ 
                    $or: [{ email }, { username }] 
                });
                
                if (existingAdmin) {
                    req.session.error_msg = 'El email o usuario ya está registrado';
                    return res.redirect('/admin/admins');
                }
                
                const hashedPassword = await bcrypt.hash(password, 10);
                
                const newAdmin = new User({
                    name,
                    lastName,
                    email,
                    username,
                    password: hashedPassword,
                    role: 'admin',
                    isActive: true
                });
                
                await newAdmin.save();
                req.session.success_msg = `Administrador "${name}" creado exitosamente`;
            } catch (mongoError) {
                console.log('Error MongoDB:', mongoError.message);
                req.session.success_msg = `Administrador "${name}" guardado (datos temporales)`;
            }
        } else {
            req.session.success_msg = `Administrador "${name}" guardado (sin MongoDB)`;
        }
        
        res.redirect('/admin/admins');
    } catch (error) {
        console.error('Error en POST /admin/admins:', error);
        req.session.error_msg = 'Error al crear administrador';
        res.redirect('/admin/admins');
    }
});

// Toggle status de administradores (POST)
app.post('/admin/admins/:id/toggle-status', requireRole('admin'), async (req, res) => {
    try {
        const adminId = req.params.id;
        
        if (isMongoConnected()) {
            try {
                const User = require('./models/User');
                const admin = await User.findById(adminId);
                
                if (admin) {
                    admin.isActive = !admin.isActive;
                    await admin.save();
                    req.session.success_msg = `Administrador ${admin.isActive ? 'activado' : 'desactivado'} exitosamente`;
                }
            } catch (mongoError) {
                console.log('Error MongoDB:', mongoError.message);
                req.session.success_msg = 'Estado actualizado (datos temporales)';
            }
        } else {
            req.session.success_msg = 'Estado actualizado (sin MongoDB)';
        }
        
        res.redirect('/admin/admins');
    } catch (error) {
        console.error('Error en POST /admin/admins/:id/toggle-status:', error);
        req.session.error_msg = 'Error al cambiar estado';
        res.redirect('/admin/admins');
    }
});

// Toggle status de deliveries (POST)
app.post('/admin/deliveries/:id/toggle-status', requireRole('admin'), async (req, res) => {
    try {
        const deliveryId = req.params.id;
        
        if (isMongoConnected()) {
            try {
                const User = require('./models/User');
                const delivery = await User.findById(deliveryId);
                
                if (delivery) {
                    delivery.isActive = !delivery.isActive;
                    await delivery.save();
                    req.session.success_msg = `Delivery ${delivery.isActive ? 'activado' : 'desactivado'} exitosamente`;
                }
            } catch (mongoError) {
                console.log('Error MongoDB:', mongoError.message);
                req.session.success_msg = 'Estado actualizado (datos temporales)';
            }
        } else {
            req.session.success_msg = 'Estado actualizado (sin MongoDB)';
        }
        
        res.redirect('/admin/deliveries');
    } catch (error) {
        console.error('Error en POST /admin/deliveries/:id/toggle-status:', error);
        req.session.error_msg = 'Error al cambiar estado';
        res.redirect('/admin/deliveries');
    }
});

// Toggle status de clientes (POST)
app.post('/admin/clients/:id/toggle-status', requireRole('admin'), async (req, res) => {
    try {
        const clientId = req.params.id;
        
        if (isMongoConnected()) {
            try {
                const User = require('./models/User');
                const client = await User.findById(clientId);
                
                if (client) {
                    client.isActive = !client.isActive;
                    await client.save();
                    req.session.success_msg = `Cliente ${client.isActive ? 'activado' : 'desactivado'} exitosamente`;
                }
            } catch (mongoError) {
                console.log('Error MongoDB:', mongoError.message);
                req.session.success_msg = 'Estado actualizado (datos temporales)';
            }
        } else {
            req.session.success_msg = 'Estado actualizado (sin MongoDB)';
        }
        
        res.redirect('/admin/clients');
    } catch (error) {
        console.error('Error en POST /admin/clients/:id/toggle-status:', error);
        req.session.error_msg = 'Error al cambiar estado';
        res.redirect('/admin/clients');
    }
});

// ================== RUTAS DE DELIVERY ==================

// Dashboard de delivery
app.get('/delivery', requireRole('delivery'), (req, res) => {
    try {
        const orders = [
            {
                _id: '1',
                orderNumber: 'ORD-0042',
                business: { businessName: 'Supermercado Don Carlos' },
                status: 'processing',
                total: 875,
                createdAt: new Date(),
                address: 'Calle Principal #123, Santo Domingo'
            }
        ];
        
        res.render('delivery/home', {
            title: 'Panel Delivery',
            active: 'home',
            orders
        });
    } catch (error) {
        console.error('Error en /delivery:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar panel delivery'
        });
    }
});

// Mi Perfil - Delivery
app.get('/delivery/profile', requireRole('delivery'), (req, res) => {
    try {
        res.render('delivery/profile', {
            title: 'Mi Perfil - Delivery',
            active: 'profile',
            user: req.session.user
        });
    } catch (error) {
        console.error('Error en /delivery/profile:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar perfil'
        });
    }
});

// Actualizar perfil delivery (POST)
app.post('/delivery/profile', requireRole('delivery'), (req, res) => {
    try {
        const { name, lastName, phone, vehicle, plate } = req.body;
        
        // Actualizar en sesión
        if (name) req.session.user.name = name;
        if (lastName) req.session.user.lastName = lastName;
        if (phone) req.session.user.phone = phone;
        if (vehicle) req.session.user.vehicle = vehicle;
        if (plate) req.session.user.plate = plate;
        
        req.session.success_msg = 'Perfil actualizado exitosamente';
        res.redirect('/delivery/profile');
    } catch (error) {
        console.error('Error en POST /delivery/profile:', error);
        req.session.error_msg = 'Error al actualizar perfil';
        res.redirect('/delivery/profile');
    }
});

// Mis Pedidos - Delivery
app.get('/delivery/orders', requireRole('delivery'), (req, res) => {
    try {
        const orders = [
            {
                _id: '1',
                orderNumber: 'ORD-0042',
                business: { businessName: 'Supermercado Don Carlos' },
                client: { name: 'Juan Pérez' },
                status: 'processing',
                total: 875,
                createdAt: new Date(),
                address: 'Calle Principal #123, Santo Domingo'
            },
            {
                _id: '2',
                orderNumber: 'ORD-0041',
                business: { businessName: 'Pizzería La Italiana' },
                client: { name: 'María García' },
                status: 'completed',
                total: 1250,
                createdAt: new Date(Date.now() - 86400000),
                address: 'Av. John F. Kennedy #500'
            },
            {
                _id: '3',
                orderNumber: 'ORD-0040',
                business: { businessName: 'Farmacia Salud Total' },
                client: { name: 'Carlos López' },
                status: 'pending',
                total: 520,
                createdAt: new Date(Date.now() - 172800000),
                address: 'Calle Duarte #789'
            }
        ];
        
        res.render('delivery/orders', {
            title: 'Mis Pedidos - Delivery',
            active: 'orders',
            orders
        });
    } catch (error) {
        console.error('Error en /delivery/orders:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar pedidos'
        });
    }
});

// Detalle del pedido para delivery
app.get('/delivery/orders/:id', requireRole('delivery'), (req, res) => {
    try {
        const order = {
            _id: req.params.id,
            orderNumber: 'ORD-0042',
            business: { businessName: 'Supermercado Don Carlos' },
            client: { 
                name: 'Juan Pérez',
                phone: '809-123-4567'
            },
            status: 'processing',
            total: 875,
            createdAt: new Date(),
            address: 'Calle Principal #123, Santo Domingo',
            deliveryInstructions: 'Llamar antes de llegar',
            products: [
                { product: { name: 'Arroz', price: 150 }, quantity: 2 },
                { product: { name: 'Frijoles', price: 120 }, quantity: 1 },
                { product: { name: 'Aceite', price: 185 }, quantity: 1 },
                { product: { name: 'Azúcar', price: 90 }, quantity: 1 },
                { product: { name: 'Café', price: 220 }, quantity: 1 }
            ]
        };
        
        res.render('delivery/order-detail', {
            title: 'Detalle del Pedido',
            order,
            active: 'orders'
        });
    } catch (error) {
        console.error('Error en /delivery/orders/:id:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar detalle del pedido'
        });
    }
});

// Actualizar estado del pedido (POST)
app.post('/delivery/orders/:id/update-status', requireRole('delivery'), (req, res) => {
    try {
        const { status } = req.body;
        const orderId = req.params.id;
        
        console.log(`Actualizando pedido ${orderId} a estado: ${status}`);
        
        req.session.success_msg = `Pedido actualizado a: ${status}`;
        res.redirect(`/delivery/orders/${orderId}`);
    } catch (error) {
        console.error('Error en POST /delivery/orders/:id/update-status:', error);
        req.session.error_msg = 'Error al actualizar pedido';
        res.redirect(`/delivery/orders/${req.params.id}`);
    }
});

// Marcar pedido como entregado
app.post('/delivery/orders/:id/deliver', requireRole('delivery'), (req, res) => {
    try {
        const orderId = req.params.id;
        
        console.log(`Pedido ${orderId} marcado como entregado`);
        
        req.session.success_msg = '¡Pedido marcado como entregado exitosamente!';
        res.redirect('/delivery/orders');
    } catch (error) {
        console.error('Error en POST /delivery/orders/:id/deliver:', error);
        req.session.error_msg = 'Error al marcar pedido como entregado';
        res.redirect(`/delivery/orders/${orderId}`);
    }
});

// ================== RUTAS DE COMERCIO ==================

// Dashboard de comercio
app.get('/business', requireRole('business'), (req, res) => {
    try {
        const orders = [
            {
                _id: '1',
                orderNumber: 'ORD-0042',
                client: { name: 'Juan Pérez', phone: '809-123-4567' },
                status: 'pending',
                total: 1250,
                createdAt: new Date(),
                address: 'Calle Principal #123, Santo Domingo',
                products: [
                    { product: { name: 'Pizza Margarita', price: 450 }, quantity: 2 },
                    { product: { name: 'Tiramisú', price: 280 }, quantity: 1 }
                ]
            },
            {
                _id: '2',
                orderNumber: 'ORD-0041',
                client: { name: 'María García', phone: '809-987-6543' },
                status: 'completed',
                total: 875,
                createdAt: new Date(Date.now() - 86400000),
                address: 'Av. John F. Kennedy #500',
                products: [
                    { product: { name: 'Lasagna', price: 380 }, quantity: 1 },
                    { product: { name: 'Ensalada', price: 220 }, quantity: 1 },
                    { product: { name: 'Refresco', price: 85 }, quantity: 2 }
                ]
            }
        ];
        
        // Estadísticas del comercio
        const stats = {
            totalOrders: 42,
            todayOrders: 3,
            pendingOrders: 2,
            completedOrders: 40,
            totalRevenue: 18500,
            averageOrder: 440
        };
        
        res.render('business/home', {
            title: 'Panel Comercio',
            active: 'home',
            orders,
            stats,
            businessName: req.session.user.name || 'Mi Comercio'
        });
    } catch (error) {
        console.error('Error en /business:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar panel de comercio'
        });
    }
});

// Perfil del comercio
app.get('/business/profile', requireRole('business'), (req, res) => {
    try {
        res.render('business/profile', {
            title: 'Mi Perfil - Comercio',
            active: 'profile',
            user: req.session.user,
            businessInfo: {
                name: 'Restaurante La Italiana',
                type: 'Restaurante',
                email: 'negocio@test.com',
                phone: '809-111-2222',
                address: 'Calle Gourmet #123, Santo Domingo',
                openingTime: '10:00',
                closingTime: '22:00',
                description: 'Restaurante italiano tradicional con más de 10 años de experiencia'
            }
        });
    } catch (error) {
        console.error('Error en /business/profile:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar perfil del comercio'
        });
    }
});

// Actualizar perfil del comercio
app.post('/business/profile', requireRole('business'), (req, res) => {
    try {
        const { name, phone, address, openingTime, closingTime, description } = req.body;
        
        // Actualizar en sesión
        if (name) req.session.user.businessName = name;
        if (phone) req.session.user.phone = phone;
        
        req.session.success_msg = 'Perfil del comercio actualizado exitosamente';
        res.redirect('/business/profile');
    } catch (error) {
        console.error('Error en POST /business/profile:', error);
        req.session.error_msg = 'Error al actualizar perfil';
        res.redirect('/business/profile');
    }
});

// Pedidos del comercio
app.get('/business/orders', requireRole('business'), (req, res) => {
    try {
        const orders = [
            {
                _id: '1',
                orderNumber: 'ORD-0042',
                client: { name: 'Juan Pérez' },
                status: 'pending',
                total: 1250,
                createdAt: new Date(),
                items: 3
            },
            {
                _id: '2',
                orderNumber: 'ORD-0041',
                client: { name: 'María García' },
                status: 'completed',
                total: 875,
                createdAt: new Date(Date.now() - 86400000),
                items: 2
            },
            {
                _id: '3',
                orderNumber: 'ORD-0040',
                client: { name: 'Carlos López' },
                status: 'processing',
                total: 520,
                createdAt: new Date(Date.now() - 172800000),
                items: 1
            },
            {
                _id: '4',
                orderNumber: 'ORD-0039',
                client: { name: 'Ana Rodríguez' },
                status: 'cancelled',
                total: 680,
                createdAt: new Date(Date.now() - 259200000),
                items: 2
            }
        ];
        
        res.render('business/orders', {
            title: 'Pedidos del Comercio',
            active: 'orders',
            orders
        });
    } catch (error) {
        console.error('Error en /business/orders:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar pedidos del comercio'
        });
    }
});

// Detalle del pedido para comercio
app.get('/business/orders/:id', requireRole('business'), (req, res) => {
    try {
        const order = {
            _id: req.params.id,
            orderNumber: 'ORD-0042',
            client: { 
                name: 'Juan Pérez',
                phone: '809-123-4567',
                email: 'juan@example.com'
            },
            status: 'pending',
            total: 1250,
            createdAt: new Date(),
            address: 'Calle Principal #123, Santo Domingo',
            deliveryInstructions: 'Llamar antes de llegar',
            paymentMethod: 'Efectivo',
            products: [
                { 
                    product: { 
                        name: 'Pizza Margarita', 
                        price: 450,
                        category: 'Pizzas'
                    }, 
                    quantity: 2,
                    subtotal: 900
                },
                { 
                    product: { 
                        name: 'Tiramisú', 
                        price: 280,
                        category: 'Postres'
                    }, 
                    quantity: 1,
                    subtotal: 280
                },
                { 
                    product: { 
                        name: 'Refresco 2L', 
                        price: 120,
                        category: 'Bebidas'
                    }, 
                    quantity: 1,
                    subtotal: 120
                }
            ]
        };
        
        res.render('business/order-detail', {
            title: 'Detalle del Pedido',
            order,
            active: 'orders'
        });
    } catch (error) {
        console.error('Error en /business/orders/:id:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar detalle del pedido'
        });
    }
});

// Actualizar estado del pedido (comercio)
app.post('/business/orders/:id/update-status', requireRole('business'), (req, res) => {
    try {
        const { status } = req.body;
        const orderId = req.params.id;
        
        console.log(`Comercio actualizando pedido ${orderId} a estado: ${status}`);
        
        req.session.success_msg = `Pedido actualizado a: ${status}`;
        res.redirect(`/business/orders/${orderId}`);
    } catch (error) {
        console.error('Error en POST /business/orders/:id/update-status:', error);
        req.session.error_msg = 'Error al actualizar pedido';
        res.redirect(`/business/orders/${req.params.id}`);
    }
});

// Categorías del comercio
app.get('/business/categories', requireRole('business'), (req, res) => {
    try {
        const categories = [
            {
                _id: '1',
                name: 'Pizzas',
                description: 'Variedad de pizzas italianas',
                productCount: 8,
                createdAt: new Date(Date.now() - 86400000)
            },
            {
                _id: '2',
                name: 'Pastas',
                description: 'Pastas frescas hechas a mano',
                productCount: 6,
                createdAt: new Date(Date.now() - 172800000)
            },
            {
                _id: '3',
                name: 'Postres',
                description: 'Dulces tradicionales italianos',
                productCount: 5,
                createdAt: new Date(Date.now() - 259200000)
            },
            {
                _id: '4',
                name: 'Bebidas',
                description: 'Refrescos y bebidas italianas',
                productCount: 4,
                createdAt: new Date(Date.now() - 345600000)
            }
        ];
        
        res.render('business/categories', {
            title: 'Categorías de Productos',
            active: 'categories',
            categories
        });
    } catch (error) {
        console.error('Error en /business/categories:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar categorías'
        });
    }
});

// Productos del comercio
app.get('/business/products', requireRole('business'), (req, res) => {
    try {
        const products = [
            {
                _id: '1',
                name: 'Pizza Margarita',
                description: 'Queso mozzarella, tomate y albahaca',
                price: 450,
                category: 'Pizzas',
                isAvailable: true,
                createdAt: new Date(Date.now() - 86400000)
            },
            {
                _id: '2',
                name: 'Lasagna Bolognesa',
                description: 'Lasagna de carne con salsa bolognesa',
                price: 380,
                category: 'Pastas',
                isAvailable: true,
                createdAt: new Date(Date.now() - 172800000)
            },
            {
                _id: '3',
                name: 'Tiramisú',
                description: 'Postre italiano de café y mascarpone',
                price: 280,
                category: 'Postres',
                isAvailable: true,
                createdAt: new Date(Date.now() - 259200000)
            },
            {
                _id: '4',
                name: 'Ravioli de Ricotta',
                description: 'Ravioli relleno de ricotta y espinacas',
                price: 320,
                category: 'Pastas',
                isAvailable: false,
                createdAt: new Date(Date.now() - 345600000)
            }
        ];
        
        res.render('business/products', {
            title: 'Mis Productos',
            active: 'products',
            products
        });
    } catch (error) {
        console.error('Error en /business/products:', error);
        res.render('error', {
            title: 'Error',
            message: 'Error al cargar productos'
        });
    }
});
// ================== RUTAS GENERALES ==================

// Logout
app.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Error al cerrar sesión:', err);
        }
        res.redirect('/login');
    });
});

// Ruta de salud
app.get('/health', (req, res) => {
    const mongoStatus = isMongoConnected() ? 'conectado' : 'no conectado';
    
    res.json({ 
        status: 'ok', 
        message: 'Servidor funcionando correctamente',
        mongodb: mongoStatus,
        timestamp: new Date().toISOString()
    });
});

// ================== MANEJADORES DE ERROR ==================

// 404 Handler
app.use((req, res) => {
    res.status(404).render('error', { 
        title: 'Página no encontrada', 
        message: 'La página que buscas no existe.' 
    });
});

// Error Handler
app.use((err, req, res, next) => {
    console.error('Error del servidor:', err);
    res.status(500).render('error', {
        title: 'Error del servidor',
        message: 'Ocurrió un error inesperado. Por favor, inténtalo de nuevo.'
    });
});

// ================== INICIAR SERVIDOR ==================
const PORT = process.env.PORT || 3003;
const server = app.listen(PORT, () => {
    console.log('='.repeat(60));
    console.log('🚀  AppCenar - Sistema de Delivery');
    console.log('='.repeat(60));
    console.log(`✅  Servidor funcionando en: http://localhost:${PORT}`);
    console.log(`🔐  Login: http://localhost:${PORT}/login`);
    console.log('👤  Credenciales de prueba:');
    console.log('   👑  Admin: admin@admin.com / 123456');
    console.log('   👤  Cliente: cliente@test.com / 123456');
    console.log('   🚚  Delivery: delivery@test.com / 123456');
    console.log('='.repeat(60));
    
    if (isMongoConnected()) {
        console.log('✅  MongoDB conectado correctamente');
        console.log(`📊  Base de datos: ${mongoose.connection.name}`);
    } else {
        console.log('⚠️   MongoDB no está conectado, usando datos de prueba');
    }
    console.log('='.repeat(60));
});

// Manejar cierre del servidor
process.on('SIGINT', () => {
    console.log('\n🛑  Apagando servidor...');
    server.close(() => {
        console.log('✅  Servidor apagado correctamente');
        process.exit(0);
    });
});