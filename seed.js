const mongoose = require('mongoose');
const User = require('./models/User');
const BusinessType = require('./models/BusinessType');
const Business = require('./models/Business');
const Category = require('./models/Category');
const Product = require('./models/Product');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const seedDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Conectado a MongoDB para seed');

        // Limpiar colecciones
        await User.deleteMany({});
        await BusinessType.deleteMany({});
        await Business.deleteMany({});
        await Category.deleteMany({});
        await Product.deleteMany({});

        // Crear admin
        const hashedPassword = await bcrypt.hash('123456', 10);
        const admin = new User({
            name: 'Administrador',
            lastName: 'Sistema',
            email: 'admin@admin.com',
            phone: '8090000000',
            username: 'admin',
            password: hashedPassword,
            role: 'admin',
            isActive: true
        });
        await admin.save();
        console.log('👑 Admin creado');

        // Crear tipos de comercio
        const businessTypesData = [
            { name: 'Restaurantes', description: 'Restaurantes y comida rápida', icon: 'restaurant.png' },
            { name: 'Mercados', description: 'Supermercados y tiendas', icon: 'market.png' },
            { name: 'Bebidas', description: 'Bares y licorerías', icon: 'drinks.png' },
            { name: 'Postres', description: 'Panaderías y pastelerías', icon: 'desserts.png' },
            { name: 'Tiendas', description: 'Tiendas diversas', icon: 'shop.png' },
            { name: 'Salud', description: 'Farmacias y productos saludables', icon: 'health.png' }
        ];
        const businessTypes = await BusinessType.insertMany(businessTypesData);
        console.log('🏪 Tipos de comercio creados');

        // Crear cliente de prueba
        const client = new User({
            name: 'Juan',
            lastName: 'Pérez',
            email: 'cliente@test.com',
            phone: '8091234567',
            username: 'juanperez',
            password: hashedPassword,
            role: 'client',
            isActive: true
        });
        await client.save();
        console.log('👤 Cliente de prueba creado');

        // Crear delivery de prueba
        const delivery = new User({
            name: 'Carlos',
            lastName: 'Rodríguez',
            email: 'delivery@test.com',
            phone: '8097654321',
            username: 'carlosd',
            password: hashedPassword,
            role: 'delivery',
            isActive: true
        });
        await delivery.save();
        console.log('🚚 Delivery de prueba creado');

        // Crear un negocio de prueba
        const restaurantType = businessTypes.find(bt => bt.name === 'Restaurantes');
        const myBusiness = await Business.create({
            businessName: 'Restaurante La Italiana',
            businessType: restaurantType._id,
            openingTime: '08:00',
            closingTime: '22:00'
        });
        console.log('🏢 Negocio de prueba creado');

        // Crear categorías para el negocio
        const pizzas = await Category.create({
            name: 'Pizzas',
            description: 'Deliciosas pizzas italianas',
            business: myBusiness._id
        });

        const pastas = await Category.create({
            name: 'Pastas',
            description: 'Pastas frescas hechas a mano',
            business: myBusiness._id
        });

        console.log('📂 Categorías creadas');

        // Crear productos para cada categoría
        await Product.insertMany([
            {
                name: 'Pizza Margherita',
                description: 'Tomate, mozzarella y albahaca',
                price: 350,
                category: pizzas._id,
                business: myBusiness._id
            },
            {
                name: 'Pizza Pepperoni',
                description: 'Con pepperoni y extra queso',
                price: 400,
                category: pizzas._id,
                business: myBusiness._id
            },
            {
                name: 'Spaghetti Bolognese',
                description: 'Con salsa boloñesa casera',
                price: 300,
                category: pastas._id,
                business: myBusiness._id
            }
        ]);
        console.log('🍕 Productos creados');

        console.log('✅ Seed completado exitosamente');
        process.exit(0);

    } catch (error) {
        console.error('❌ Error en seed:', error);
        process.exit(1);
    }
};

seedDatabase();