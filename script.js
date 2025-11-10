// === Currency API Integration (Improved with Smart Cache) ===
let exchangeRates = {};
let currentCurrency = localStorage.getItem('selectedCurrency') || 'USD';
const baseCurrency = 'USD';

// Available currencies
const currencies = {
    'USD': { symbol: '$', name: 'US Dollar' },
    'EUR': { symbol: '€', name: 'Euro' },
    'GBP': { symbol: '£', name: 'British Pound' },
    'JPY': { symbol: '¥', name: 'Japanese Yen' },
    'KZT': { symbol: '₸', name: 'Kazakh Tenge' },
    'RUB': { symbol: '₽', name: 'Russian Ruble' },
    'CNY': { symbol: '¥', name: 'Chinese Yuan' },
    'AED': { symbol: 'د.إ', name: 'UAE Dirham' }
};

// Fetch exchange rates with cache logic
async function fetchExchangeRates() {
    try {
        const cached = localStorage.getItem('exchangeRates');
        if (cached) {
            const parsed = JSON.parse(cached);
            const age = Date.now() - parsed.timestamp;

            // If the cache is more than 1 hour old, use it without updating
            if (age < 60 * 60 * 1000 && parsed.rates) {
                exchangeRates = parsed.rates;
                console.log('💾 Using cached exchange rates.');
                updateAllPrices();
                return;
            }
        }

        // Otherwise, we update from the API
        const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${baseCurrency}`);
        const data = await response.json();
        exchangeRates = data.rates;

        localStorage.setItem('exchangeRates', JSON.stringify({
            rates: exchangeRates,
            timestamp: Date.now()
        }));

        updateAllPrices();
        showCurrencyUpdateSuccess(); 

    } catch (error) {
        console.error('⚠️ Error fetching exchange rates:', error);
        loadCachedRates();
        showCurrencyUpdateError();
    }
}

// Load cached rates if API fails
function loadCachedRates() {
    const cached = localStorage.getItem('exchangeRates');
    if (cached) {
        const data = JSON.parse(cached);
        // Use cached rates if less than 24 hours old
        if (Date.now() - data.timestamp < 24 * 60 * 60 * 1000) {
            exchangeRates = data.rates;
            updateAllPrices();
        }
    }
}

// Convert price to selected currency
function convertPrice(priceUSD) {
    if (!exchangeRates[currentCurrency]) {
        return priceUSD;
    }
    return priceUSD * exchangeRates[currentCurrency];
}

// Format price with currency symbol
function formatPrice(price) {
    const converted = convertPrice(price);
    const symbol = currencies[currentCurrency]?.symbol || '$';
    
    // Format based on currency
    if (currentCurrency === 'JPY' || currentCurrency === 'KZT') {
        return `${symbol}${Math.round(converted).toLocaleString()}`;
    }
    return `${symbol}${converted.toFixed(2)}`;
}

// Update all prices on the page
function updateAllPrices() {
    // Update product prices
    $('.product-price').each(function() {
        const originalPrice = parseFloat($(this).data('original-price'));
        if (originalPrice) {
            $(this).text(formatPrice(originalPrice));
        }
    });
    
    // Update cart if on cart page
    if ($('#cartItems').length) {
        renderCart();
    }
    
    // Update currency display
    updateCurrencyDisplay();
}

// Update currency display
function updateCurrencyDisplay() {
    $('.current-currency').text(currentCurrency);
    $('#currencySelector').val(currentCurrency);
}

// Show success notification
function showCurrencyUpdateSuccess() {
    const toast = `
        <div class="toast align-items-center text-white bg-success border-0 show" role="alert" style="position: fixed; top: 80px; right: 20px; z-index: 9999;">
            <div class="d-flex">
                <div class="toast-body">
                    <i class="fas fa-check-circle me-2"></i>
                    Exchange rates updated successfully!
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        </div>
    `;
    $('body').append(toast);
    setTimeout(() => {
        $('.toast').fadeOut(300, function() { $(this).remove(); });
    }, 3000);
}

// Show error notification
function showCurrencyUpdateError() {
    const toast = `
        <div class="toast align-items-center text-white bg-warning border-0 show" role="alert" style="position: fixed; top: 80px; right: 20px; z-index: 9999;">
            <div class="d-flex">
                <div class="toast-body">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    Using cached rates. Check your connection.
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        </div>
    `;
    $('body').append(toast);
    setTimeout(() => {
        $('.toast').fadeOut(300, function() { $(this).remove(); });
    }, 3000);
}

// Handle currency change
$('#currencySelector').on('change', function() {
    currentCurrency = $(this).val();
    localStorage.setItem('selectedCurrency', currentCurrency);
    updateAllPrices();
    
    // Show currency change notification
    const currencyName = currencies[currentCurrency].name;
    const toast = `
        <div class="toast align-items-center text-white bg-primary border-0 show" role="alert" style="position: fixed; top: 80px; right: 20px; z-index: 9999;">
            <div class="d-flex">
                <div class="toast-body">
                    <i class="fas fa-exchange-alt me-2"></i>
                    Currency changed to ${currencyName}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        </div>
    `;
    $('body').append(toast);
    setTimeout(() => {
        $('.toast').fadeOut(300, function() { $(this).remove(); });
    }, 2000);
});

// Cart functionality
let cart = JSON.parse(localStorage.getItem('cart')) || [];

// Update cart count
function updateCartCount() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    $('.cart-count').text(count);
}

// Add to cart
$(document).on('click', '.add-to-cart', function() {
    const productName = $(this).data('product');
    const productPrice = parseFloat($(this).data('price'));
    const productImage = $(this).closest('.product-card').find('img').attr('src');
    
    const existingItem = cart.find(item => item.name === productName);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            name: productName,
            price: productPrice,
            quantity: 1,
            image: productImage
        });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    
    // Show toast
    const toast = new bootstrap.Toast(document.getElementById('cartToast'));
    toast.show();
});

// Product filtering
$('.filter-btn').on('click', function() {
    $('.filter-btn').removeClass('active');
    $(this).addClass('active');
    
    const filter = $(this).data('filter');
    
    if (filter === 'all') {
        $('.product-item').fadeIn(400);
    } else {
        $('.product-item').fadeOut(400);
        $(`.product-item[data-category="${filter}"]`).fadeIn(400);
    }
});

// Cart page
if ($('#cartItems').length) {
    function renderCart() {
        const cartItemsContainer = $('#cartItems');
        const emptyCart = $('#emptyCart');
        
        if (cart.length === 0) {
            cartItemsContainer.hide();
            emptyCart.show();
            $('#checkoutBtn').prop('disabled', true);
        } else {
            cartItemsContainer.show();
            emptyCart.hide();
            $('#checkoutBtn').prop('disabled', false);
            
            cartItemsContainer.empty();
            
            cart.forEach((item, index) => {
                const itemHtml = `
                    <div class="cart-item" data-index="${index}">
                        <img src="${item.image || 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=100&h=100&fit=crop'}" alt="${item.name}">
                        <div class="cart-item-info">
                            <h5>${item.name}</h5>
                            <p class="text-muted mb-0">${formatPrice(item.price)}</p>
                        </div>
                        <div class="cart-item-actions">
                            <div class="quantity-controls">
                                <button class="decrease-qty" data-index="${index}">-</button>
                                <span>${item.quantity}</span>
                                <button class="increase-qty" data-index="${index}">+</button>
                            </div>
                            <strong>${formatPrice(item.price * item.quantity)}</strong>
                            <button class="btn btn-danger btn-sm remove-item" data-index="${index}">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                `;
                cartItemsContainer.append(itemHtml);
            });
            
            updateCartTotals();
        }
    }
    
    function updateCartTotals() {
        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const tax = subtotal * 0.1;
        const total = subtotal + tax;
        
        $('#subtotal').text(formatPrice(subtotal));
        $('#tax').text(formatPrice(tax));
        $('#total').text(formatPrice(total));
    }
    
    // Increase quantity
    $(document).on('click', '.increase-qty', function() {
        const index = $(this).data('index');
        cart[index].quantity += 1;
        localStorage.setItem('cart', JSON.stringify(cart));
        renderCart();
    });
    
    // Decrease quantity
    $(document).on('click', '.decrease-qty', function() {
        const index = $(this).data('index');
        if (cart[index].quantity > 1) {
            cart[index].quantity -= 1;
            localStorage.setItem('cart', JSON.stringify(cart));
            renderCart();
        }
    });
    
    // Remove item
    $(document).on('click', '.remove-item', function() {
        const index = $(this).data('index');
        cart.splice(index, 1);
        localStorage.setItem('cart', JSON.stringify(cart));
        renderCart();
    });
    
    // Apply discount
    $('#applyDiscount').on('click', function() {
        const code = $('#discountCode').val().toUpperCase();
        const discountMessage = $('#discountMessage');
        
        if (code === 'SAVE10') {
            discountMessage.text('✓ 10% discount applied!').fadeIn();
            setTimeout(() => discountMessage.fadeOut(), 3000);
        } else if (code) {
            discountMessage.text('Invalid discount code').removeClass('text-success').addClass('text-danger').fadeIn();
            setTimeout(() => {
                discountMessage.fadeOut();
                discountMessage.removeClass('text-danger').addClass('text-success');
            }, 3000);
        }
    });
    
    // Place order
    $('#placeOrderBtn').on('click', function() {
        const form = $('#checkoutForm')[0];
        
        if (form.checkValidity()) {
            $('#checkoutModal').modal('hide');
            $('#successModal').modal('show');
            
            // Clear cart
            cart = [];
            localStorage.setItem('cart', JSON.stringify(cart));
            
            setTimeout(() => {
                $('#successModal').modal('hide');
                window.location.href = 'products.html';
            }, 3000);
        } else {
            form.reportValidity();
        }
    });
    
    renderCart();
}

// Newsletter form
$('#newsletterForm').on('submit', function(e) {
    e.preventDefault();
    
    const email = $('#newsletterEmail').val();
    
    if (email) {
        $('#subscribeSuccess').fadeIn();
        $(this).trigger('reset');
        
        setTimeout(() => {
            $('#subscribeSuccess').fadeOut();
            $('#newsletterModal').modal('hide');
        }, 2000);
    }
});

// Contact form validation
$('#contactForm').on('submit', function(e) {
    e.preventDefault();
    
    const form = this;
    
    if (form.checkValidity()) {
        $('#formSuccess').fadeIn();
        $(this).trigger('reset');
        $(this).removeClass('was-validated');
        
        setTimeout(() => {
            $('#formSuccess').fadeOut();
        }, 5000);
    } else {
        $(this).addClass('was-validated');
    }
});

// Live chat
$('#sendChat').on('click', function() {
    const message = $('#chatInput').val().trim();
    
    if (message) {
        const userMessage = `
            <div class="chat-message user-message">
                <strong>You</strong>
                <p>${message}</p>
                <small class="text-muted">Just now</small>
            </div>
        `;
        
        $('#chatMessages').append(userMessage);
        $('#chatInput').val('');
        
        // Scroll to bottom
        $('#chatMessages').scrollTop($('#chatMessages')[0].scrollHeight);
        
        // Simulate bot response
        setTimeout(() => {
            const botResponse = `
                <div class="chat-message bot-message">
                    <strong>Support Agent</strong>
                    <p>Thank you for your message. A support agent will assist you shortly.</p>
                    <small class="text-muted">Just now</small>
                </div>
            `;
            $('#chatMessages').append(botResponse);
            $('#chatMessages').scrollTop($('#chatMessages')[0].scrollHeight);
        }, 1000);
    }
});

// Enter key for chat
$('#chatInput').on('keypress', function(e) {
    if (e.which === 13) {
        $('#sendChat').click();
    }
});

// Counter animation for stats
function animateCounter(element) {
    const target = parseInt($(element).data('target'));
    const duration = 2000;
    const steps = 50;
    const increment = target / steps;
    let current = 0;
    
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            $(element).text(target.toLocaleString());
            clearInterval(timer);
        } else {
            $(element).text(Math.floor(current).toLocaleString());
        }
    }, duration / steps);
}

// Initialize counters when visible
if ($('.counter').length) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
                observer.unobserve(entry.target);
            }
        });
    });
    
    $('.counter').each(function() {
        observer.observe(this);
    });
}

// Smooth scroll
$('a[href^="#"]').on('click', function(e) {
    const target = $(this.getAttribute('href'));
    if (target.length) {
        e.preventDefault();
        $('html, body').stop().animate({
            scrollTop: target.offset().top - 100
        }, 1000);
    }
});

// Add loading animation
$(window).on('load', function() {
    $('body').addClass('fade-in');
});

// Navbar scroll effect
$(window).on('scroll', function() {
    if ($(window).scrollTop() > 50) {
        $('.header-section').addClass('shadow-lg');
    } else {
        $('.header-section').removeClass('shadow-lg');
    }
});

// Initialize tooltips
var tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
var tooltipList = tooltipTriggerList.map(function (tooltipTriggerEl) {
    return new bootstrap.Tooltip(tooltipTriggerEl);
});

// Product card hover effect
$('.product-card').hover(
    function() {
        $(this).find('img').css('transform', 'scale(1.05)');
    },
    function() {
        $(this).find('img').css('transform', 'scale(1)');
    }
);

// Store original prices on product cards
function storeOriginalPrices() {
    $('.product-price').each(function() {
        if (!$(this).data('original-price')) {
            const priceText = $(this).text().replace(/[^0-9.]/g, '');
            $(this).data('original-price', parseFloat(priceText));
        }
    });
}

// Initialize on page load
$(document).ready(function() {
    // Store original prices
    storeOriginalPrices();
    
    // Initialize currency
    updateCurrencyDisplay();
    
    // Fetch exchange rates
    fetchExchangeRates();
    
    // Refresh rates every hour
    setInterval(fetchExchangeRates, 60 * 60 * 1000);
    
    // Update cart count
    updateCartCount();
    
    // Add animation to elements on scroll
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -100px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);
    
    $('.product-card, .value-card, .category-card').each(function() {
        this.style.opacity = '0';
        this.style.transform = 'translateY(20px)';
        this.style.transition = 'all 0.6s ease';
        observer.observe(this);
    });
});