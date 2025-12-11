const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    phone: {
        type: String,
        trim: true
    },
    password: {
        type: String,
        required: function() {
            return this.role !== 'client'; // Clientes pueden no tener contraseña al registrarse
        }
    },
    role: {
        type: String,
        required: true,
        enum: ['admin', 'client', 'delivery', 'business'],
        default: 'client'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    // Campos específicos para delivery
    vehicle: String,
    plate: String,
    status: {
        type: String,
        enum: ['available', 'busy', 'offline'],
        default: 'offline'
    },
    // Campos específicos para business
    businessName: String,
    businessType: mongoose.Schema.Types.ObjectId,
    address: String,
    description: String,
    openingTime: String,
    closingTime: String,
    logo: String
}, {
    timestamps: true
});

module.exports = mongoose.model('User', userSchema);