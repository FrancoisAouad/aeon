/* eslint-disable prettier/prettier */
import React from 'react';
import { useNavigate } from 'react-router-dom';
import './products.css';
import { PRODUCTS_DATA } from './products.config';

export const ProductsPage: React.FC = () => {
    const navigate = useNavigate();

    const handleProductClick = (productId: string) => {
        navigate(`/products/${productId}`);
    };

    const getBadgeClass = (status: string) => {
        switch (status) {
            case 'Released':
                return 'badge-healthy';
            case 'In Development':
                return 'badge-stable';
            case 'Code Freeze':
                return 'badge-building';
            case 'DEV':
                return 'badge-dev';
            default:
                return 'badge-dev';
        }
    };

    return (
        <div className="portfolio-container">
            <div className="portfolio-header">
                <h1 className="portfolio-title">Products</h1>
                <div className="portfolio-subtitle">List of Aeon products.</div>
            </div>

            <div className="portfolio-grid">
                {PRODUCTS_DATA.map((product) => (
                    <div
                        key={product.id}
                        className="product-card"
                        onClick={() => handleProductClick(product.id)}
                    >
                        <div>
                            <h3 className="product-name">{product.name}</h3>
                            <div className="product-meta">Latest: {product.version}</div>
                        </div>

                        <span className={`status-badge ${getBadgeClass(product.status)}`}>
                            {product.status}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
};