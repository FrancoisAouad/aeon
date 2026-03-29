/* eslint-disable prettier/prettier */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProductService } from './products.service';
import { Product } from '../../global/global.interfaces';
import { EToastType } from '../../global/global.enums';
import { showToast } from '../../utils/common-utils';
import './products.css';

export const ProductsPage: React.FC = () => {
    const navigate = useNavigate();
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [total, setTotal] = useState<number>(0);

    // Fetch products on mount
    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        setLoading(true);
        try {
            /**
             * The Service returns the full body: { data: Product[], meta: { total: number ... } }
             */
            const result = await ProductService.getAll({
                page: 1,
                limit: 50,
                sortBy: 'name',
                sort: 'asc'
            });

            // Standardized extraction based on your Interceptor fix
            if (result && result.data) {
                setProducts(result.data);
                if (result.meta) setTotal(result.meta.total);
            } else {
                // Fallback for raw arrays
                const dataArray = Array.isArray(result) ? result : [];
                setProducts(dataArray);
                setTotal(dataArray.length);
            }
        } catch (error) {
            console.error("Aeon Registry Sync Error:", error);
            showToast(EToastType.ERROR, 'Failed to synchronize with Aeon Product Registry.');
        } finally {
            setLoading(false);
        }
    };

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
            default:
                return 'badge-dev';
        }
    };

    return (
        <div className="portfolio-container">
            <div className="portfolio-header">
                <div className="flex justify-between items-center w-full">
                    <div>
                        <h1 className="portfolio-title">Products</h1>
                        <div className="portfolio-subtitle">
                            {total > 0 ? `${total} Active assets` : 'No assets'} in the Aeon ecosystem.
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <button className="m-icon-btn" onClick={fetchProducts} title="Refresh Registry">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '20px' }}>
                                <polyline points="23 4 23 10 17 10"></polyline>
                                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="m-empty-state" style={{ height: '300px' }}>
                    <div className="text-subtle font-mono animate-pulse">Decrypting registry data...</div>
                </div>
            ) : (
                <div className="portfolio-grid">
                    {products.length === 0 ? (
                        <div className="m-empty-state">No products found in the database.</div>
                    ) : (
                        products.map((product) => (
                            <div
                                key={product.id}
                                className="product-card"
                                onClick={() => handleProductClick(product.id)}
                            >
                                <div className="flex flex-column gap-1">
                                    <h3 className="product-name">{product.name}</h3>
                                    <div className="product-meta font-mono text-xs">v{product.version}</div>
                                </div>

                                <div className="flex flex-column items-end gap-2">
                                    <span className={`status-badge ${getBadgeClass(product.status)}`}>
                                        {product.status}
                                    </span>

                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};