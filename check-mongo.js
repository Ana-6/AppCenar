const mongoose = require('mongoose');

async function checkMongoDB() {
    try {
        await mongoose.connect('mongodb://127.0.0.1:27017/appcenar', {
            serverSelectionTimeoutMS: 3000
        });
        
        console.log('✅ MongoDB está funcionando correctamente');
        console.log('📊 Estado de conexión:', mongoose.connection.readyState);
        console.log('🏢 Base de datos:', mongoose.connection.name);
        
        // Listar colecciones
        const collections = await mongoose.connection.db.listCollections().toArray();
        console.log('📚 Colecciones disponibles:', collections.map(c => c.name));
        
        mongoose.connection.close();
    } catch (error) {
        console.error('❌ Error al conectar a MongoDB:', error.message);
        console.log('\n💡 Solución:');
        console.log('1. Asegúrate de que MongoDB esté instalado');
        console.log('2. Inicia el servicio: brew services start mongodb-community (macOS)');
        console.log('3. O ejecuta: mongod --dbpath /usr/local/var/mongodb');
    }
}

checkMongoDB();