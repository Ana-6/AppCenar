// seed-admin.js
const mongoose = require('mongoose');
const User = require('./models/User');
const BusinessType = require('./models/BusinessType');
const Business = require('./models/Business');
require('dotenv').config();

const seedDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Conectado a MongoDB');
        
        // Crear tipos de comercio
        const businessTypes = [
            { name: 'Restaurantes', description: 'Restaurantes y comida rápida' },
            { name: 'Supermercados', description: 'Supermercados y mercados' },
            { name: 'Farmacias', description: 'Farmacias y productos de salud' },
            { name: 'Tiendas', description: 'Tiendas diversas' },
            { name: 'Bebidas', description: 'Bares y licorerías' },
            { name: 'Postres', description: 'Panaderías y pastelerías' }
        ];
        
        await BusinessType.deleteMany({});
        const createdTypes = await BusinessType.insertMany(businessTypes);
        console.log('🏪 Tipos de comercio creados');
        
        // Crear comercio de prueba
        const testBusiness = new Business({
            businessName: 'Pizzería La Italiana',
            phone: '809-123-4567',
            email: 'pizzeria@test.com',
            openingTime: '08:00',
            closingTime: '22:00',
            businessType: createdTypes[0]._id,
            isActive: true,
            user: null // Este sería el ID del usuario comercio
        });
        
        await testBusiness.save();
        console.log('🍕 Comercio de prueba creado');
        
        console.log('✅ Seed completado exitosamente');
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error en seed:', error);
        process.exit(1);
    }
};

seedDatabase();