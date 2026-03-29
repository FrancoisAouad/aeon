/* eslint-disable prettier/prettier */
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ProductService } from '../products/products.service';
import { Product } from '../../global/global.interfaces';
import { EToastType } from '../../global/global.enums';
import { showToast } from '../../utils/common-utils';
import { ClientMatrix } from '../client-matrix/client-matrix';
import './products-details.css';

export const ProductDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [activeTab, setActiveTab] = useState('pipeline');

    useEffect(() => {
        if (id) fetchProductDetails(id);
    }, [id]);

    const fetchProductDetails = async (productId: string) => {
        setLoading(true);
        try {
            const result = await ProductService.getOne(productId);

            if (result && result.id) {
                setProduct(result);
            } else if (result && result.data) {
                setProduct(result.data);
            }
        } catch (error) {
            console.error("Registry Sync Error:", error);
            showToast(EToastType.ERROR, 'Asset not found in registry.');
            navigate('/products');
        } finally {
            setLoading(false);
        }
    };

    const getBadgeClass = (status: string) => {
        switch (status) {
            case 'Released': return 'badge-released';
            case 'Code Freeze': return 'badge-submitted';
            case 'In Development': return 'badge-dev';
            default: return 'badge-dev';
        }
    };

    if (loading) return (
        <div className="portfolio-container p-5 font-mono text-subtle animate-pulse">
            Querying Registry for Asset {id}...
        </div>
    );

    if (!product) return null;

    return (
        <div className="portfolio-container">
            <div className="back-link" onClick={() => navigate('/products')}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '16px' }}>
                    <line x1="19" y1="12" x2="5" y2="12"></line>
                    <polyline points="12 19 5 12 12 5"></polyline>
                </svg>
                <span>Back to Portfolio</span>
            </div>

            <div className="detail-header">
                <div>
                    <h1 className="detail-title">{product.name}</h1>
                    <div className="detail-subtitle font-mono text-xs">
                        ID: <span className="text-main">{product.id}</span> • Latest: <span className="text-main">v{product.version}</span>
                    </div>
                </div>
                <button className="m-btn m-btn-primary">+ New Release</button>
            </div>

            {/* TAB RENDERING */}
            <div className="tabs-container">
                {['pipeline', 'clients', 'documentation', 'settings'].map(tab => (
                    <div
                        key={tab}
                        className={`tab-item ${activeTab === tab ? 'active' : ''}`}
                        onClick={() => setActiveTab(tab)}
                    >
                        {tab === 'pipeline' ? 'Releases' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </div>
                ))}
            </div>

            {activeTab === 'pipeline' && (
                <div className="table-card">
                    <table className="custom-table">
                        <thead>
                            <tr>
                                <th style={{ width: '25%' }}>Version</th>
                                <th style={{ width: '15%' }}>Type</th>
                                <th style={{ width: '20%' }}>Date</th>
                                <th style={{ width: '20%' }}>Status</th>
                                <th style={{ width: '20%', textAlign: 'center' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {product.releases && product.releases.length > 0 ? (
                                [...product.releases]
                                    .sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }))
                                    .map((rel: any) => (
                                        <tr key={rel.id}>
                                            <td className="version-cell font-mono">{rel.version}</td>
                                            <td className="type-label">{rel.type}</td>
                                            <td className="text-subtle">{rel.date}</td>
                                            <td>
                                                <span className={`status-badge ${getBadgeClass(rel.status)}`}>
                                                    {rel.status}
                                                </span>
                                            </td>
                                            <td style={{ textAlign: 'center' }}>
                                                <span className="action-dots">•••</span>
                                            </td>
                                        </tr>
                                    ))
                            ) : (
                                <tr>
                                    <td colSpan={5} className="text-center p-4 text-subtle italic">
                                        No releases recorded for this asset.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === 'clients' && (
                <div className="mt-4">
                    {/* THE FIX: Pass the productId prop to the matrix component */}
                    <ClientMatrix productId={product.id} />
                </div>
            )}

            {activeTab === 'settings' && <div className="p-4 card m-empty-state">Configuration for {product.name}</div>}
            {activeTab === 'documentation' && <div className="p-4 card m-empty-state">Technical documentation for {product.name}</div>}
        </div>
    );
};