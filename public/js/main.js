// Funciones generales para la aplicación

// Toast de notificaciones
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast align-items-center text-white bg-${type} border-0`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'assertive');
    toast.setAttribute('aria-atomic', 'true');
    
    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">
                ${message}
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
    `;
    
    const toastContainer = document.getElementById('toast-container') || createToastContainer();
    toastContainer.appendChild(toast);
    
    const bsToast = new bootstrap.Toast(toast);
    bsToast.show();
    
    // Remover después de que se oculta
    toast.addEventListener('hidden.bs.toast', function() {
        toast.remove();
    });
}

function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    container.style.zIndex = '1050';
    document.body.appendChild(container);
    return container;
}

// Confirmación de eliminación
function confirmDelete(message, callback) {
    if (confirm(message || '¿Está seguro que desea eliminar este elemento?')) {
        if (typeof callback === 'function') {
            callback();
        }
        return true;
    }
    return false;
}

// Formatear moneda
function formatCurrency(amount) {
    return new Intl.NumberFormat('es-DO', {
        style: 'currency',
        currency: 'DOP',
        minimumFractionDigits: 2
    }).format(amount);
}

// Cargar direcciones para modal
async function loadAddressesForModal() {
    try {
        const response = await fetch('/client/api/addresses');
        const addresses = await response.json();
        
        const container = document.getElementById('addresses-list');
        if (!container) return;
        
        if (addresses.length === 0) {
            container.innerHTML = `
                <div class="text-center py-3">
                    <p class="text-muted">No tienes direcciones guardadas</p>
                </div>
            `;
        } else {
            container.innerHTML = addresses.map(address => `
                <div class="form-check mb-3">
                    <input class="form-check-input" type="radio" 
                           name="modalAddressId" value="${address._id}"
                           ${address.isDefault ? 'checked' : ''}>
                    <label class="form-check-label">
                        <strong>${address.name}</strong>
                        <p class="mb-0 text-muted small">${address.description}</p>
                    </label>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading addresses:', error);
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    // Auto-dismiss alerts después de 5 segundos
    setTimeout(() => {
        document.querySelectorAll('.alert:not(.alert-permanent)').forEach(alert => {
            const bsAlert = new bootstrap.Alert(alert);
            bsAlert.close();
        });
    }, 5000);
    
    // Agregar clase a alerts que no sean permanentes
    document.querySelectorAll('.alert').forEach(alert => {
        if (!alert.classList.contains('alert-dismissible')) {
            alert.classList.add('alert-permanent');
        }
    });
});