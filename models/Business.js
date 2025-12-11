const mongoose = require('mongoose');

const BusinessSchema = new mongoose.Schema({
    businessName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    businessType: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'BusinessType' 
    },
    openingTime: { type: String, required: true },
    closingTime: { type: String, required: true },
    address: { type: String, required: true },
    description: { type: String, default: '' },
    isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Business', BusinessSchema);