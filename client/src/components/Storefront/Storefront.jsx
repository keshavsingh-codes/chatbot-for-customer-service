import React, { useState } from 'react';
import { ShoppingBag, Search, Truck, RotateCcw, ShieldCheck, ArrowRight, Star, ChevronRight, Settings } from 'lucide-react';
import './Storefront.css';

export function Storefront({ onToggleAdmin }) {
  const [searchQuery, setSearchQuery] = useState('');

  const featuredProducts = [
    {
      id: 1,
      name: "Apex Wireless Earbuds Pro",
      category: "Audio",
      price: "$129.99",
      rating: 4.8,
      reviews: 142,
      image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=400&q=80"
    },
    {
      id: 2,
      name: "ChronoFit Smart Watch v2",
      category: "Wearables",
      price: "$199.99",
      rating: 4.7,
      reviews: 98,
      image: "https://images.unsplash.com/photo-1542496658-e33a6d0d50f6?auto=format&fit=crop&w=400&q=80"
    },
    {
      id: 3,
      name: "Nebula LED Mechanical Keyboard",
      category: "Accessories",
      price: "$89.99",
      rating: 4.9,
      reviews: 215,
      image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=400&q=80"
    },
    {
      id: 4,
      name: "Quantum Charge Power Bank 20k",
      category: "Power",
      price: "$49.99",
      rating: 4.6,
      reviews: 84,
      image: "https://images.unsplash.com/photo-1609592424109-dd9892f1b17c?auto=format&fit=crop&w=400&q=80"
    }
  ];

  return (
    <div className="storefront-container">
      {/* Navigation Header */}
      <header className="store-header">
        <div className="store-nav-container">
          <div className="store-logo">
            <ShoppingBag className="logo-icon" />
            <span>ShopSphere</span>
          </div>

          <div className="search-bar-wrapper">
            <Search className="search-icon" size={16} />
            <input 
              type="text" 
              placeholder="Search products, orders, or support..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <nav className="store-menu">
            <a href="#shop" className="active">Shop</a>
            <a href="#categories">Categories</a>
            <a href="#deals">Deals</a>
            <button className="admin-portal-link" onClick={onToggleAdmin}>
              <Settings size={14} />
              <span>Admin Console</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Hero Banner Section */}
      <section className="hero-section">
        <div className="hero-overlay"></div>
        <div className="hero-content">
          <span className="promo-tag">SUMMER SALE IS LIVE - UP TO 40% OFF</span>
          <h1>Next-Gen Tech Essentials</h1>
          <p>Upgrade your digital lifestyle with premium, high-performance gadgets designed for the future.</p>
          <div className="hero-actions">
            <a href="#shop" className="hero-btn-primary">
              <span>Shop Collection</span>
              <ArrowRight size={16} />
            </a>
            <a href="#learn" className="hero-btn-secondary">Explore Features</a>
          </div>
        </div>
      </section>

      {/* Trust Highlights Section */}
      <section className="highlights-section">
        <div className="highlight-card">
          <Truck className="highlight-icon" />
          <div>
            <h4>Free Shipping</h4>
            <p>On all orders above $50</p>
          </div>
        </div>
        <div className="highlight-card">
          <RotateCcw className="highlight-icon" />
          <div>
            <h4>30-Day Returns</h4>
            <p>Hassle-free, prepaid label</p>
          </div>
        </div>
        <div className="highlight-card">
          <ShieldCheck className="highlight-icon" />
          <div>
            <h4>Secure Payments</h4>
            <p>SSL encrypted checkout</p>
          </div>
        </div>
      </section>

      {/* Featured Products Grid */}
      <section id="shop" className="products-section">
        <div className="section-header-store">
          <div>
            <h2>Featured Products</h2>
            <p>Our top-rated products of the season</p>
          </div>
          <a href="#all" className="view-all-link">
            <span>View All</span>
            <ChevronRight size={16} />
          </a>
        </div>

        <div className="products-grid">
          {featuredProducts.map(product => (
            <div key={product.id} className="product-card">
              <div className="product-image-container">
                <img src={product.image} alt={product.name} className="product-image" />
                <span className="category-tag">{product.category}</span>
              </div>
              <div className="product-info">
                <h3>{product.name}</h3>
                <div className="product-rating">
                  <div className="stars">
                    <Star size={12} fill="var(--color-warning)" stroke="var(--color-warning)" />
                    <span>{product.rating}</span>
                  </div>
                  <span className="reviews">({product.reviews} reviews)</span>
                </div>
                <div className="product-footer">
                  <span className="price">{product.price}</span>
                  <button className="add-to-cart-btn">Buy Now</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="store-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <div className="store-logo">
              <ShoppingBag className="logo-icon" />
              <span>ShopSphere</span>
            </div>
            <p>Your one-stop destination for premium digital accessories and wearables.</p>
          </div>
          <div className="footer-links">
            <div>
              <h5>Shop</h5>
              <a href="#audio">Audio</a>
              <a href="#wearables">Wearables</a>
              <a href="#accessories">Accessories</a>
            </div>
            <div>
              <h5>Support</h5>
              <a href="#help">Help Center</a>
              <a href="#returns">Returns & Refunds</a>
              <a href="#shipping">Track Shipment</a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2026 ShopSphere Inc. All rights reserved. Powered by ShopSphere Intelligent AI Assistant.</p>
        </div>
      </footer>
    </div>
  );
}

export default Storefront;
