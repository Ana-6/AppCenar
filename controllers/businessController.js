const Business = require('../models/Business');
const BusinessType = require('../models/BusinessType');
const Category = require('../models/Category');
const Product = require('../models/Product');

// Mostrar productos de un negocio
exports.showBusinessProducts = async (req, res) => {
    try {
        const businessId = req.params.id;

        // Buscar negocio
        const business = await Business.findById(businessId).populate('businessType');
        if (!business) {
            return res.status(404).render('errors/404', { message: 'Negocio no encontrado' });
        }

        // Obtener categorías del negocio
        const categories = await Category.find({ business: businessId }).lean();

        // Para cada categoría, obtener los productos disponibles
        for (let category of categories) {
            const products = await Product.find({ 
                category: category._id,
                isAvailable: true
            }).lean();
            category.products = products; // Agregamos productos a la categoría
        }

        res.render('client/businessProducts', {
            business: business.toObject(),
            categories
        });

    } catch (error) {
        console.error('Error al cargar productos del negocio:', error);
        res.status(500).render('errors/500', { message: 'Ocurrió un error al cargar los productos' });
    }
};