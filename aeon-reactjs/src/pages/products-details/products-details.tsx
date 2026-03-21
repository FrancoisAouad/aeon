/* eslint-disable prettier/prettier */
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import './products-details.css';
import { PRODUCTS_DATA } from '../products/products.config';
import { Product } from '../../global/global.interfaces';
import { ClientMatrix } from '../client-matrix/client-matrix';

export const ProductDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState<'pipeline' | 'clients' | 'settings' | 'documentation'>('pipeline');

    const [product, setProduct] = useState<Product | null>(null);

    useEffect(() => {
        const found = PRODUCTS_DATA.find(p => p.id === id);

        if (found) {
            setProduct(found);
        }
    }, [id]);

    const getBadgeClass = (status: string) => {
        switch (status) {
            case 'RELEASED':
                return 'badge-released';
            case 'SUBMITTED':
                return 'badge-submitted';
            case 'DEV':
                return 'badge-dev';
            default:
                return 'badge-dev';
        }
    };

    if (!product) {
        return <div className="p-5">Loading...</div>;
    }

    return (
        <div className="portfolio-container">
            <div className="back-link" onClick={() => navigate('/products')}>
                <i className="pi pi-arrow-left"></i>
                <span>Back to Portfolio</span>
            </div>

            <div className="detail-header">
                <div>
                    <h1 className="detail-title">{product.name}</h1>
                    <div className="detail-subtitle">Latest Version: {product.version}</div>
                </div>

                <button className="ghost-button">+ New Release</button>
            </div>

            <div className="tabs-container">
                <div
                    className={`tab-item ${activeTab === 'pipeline' ? 'active' : ''}`}
                    onClick={() => setActiveTab('pipeline')}
                >
                    Releases
                </div>
                <div
                    className={`tab-item ${activeTab === 'clients' ? 'active' : ''}`}
                    onClick={() => setActiveTab('clients')}
                >
                    Clients
                </div>
                <div
                    className={`tab-item ${activeTab === 'documentation' ? 'active' : ''}`}
                    onClick={() => setActiveTab('documentation')}
                >
                    Documentation
                </div>
                <div
                    className={`tab-item ${activeTab === 'settings' ? 'active' : ''}`}
                    onClick={() => setActiveTab('settings')}
                >
                    Settings
                </div>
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
                            {product.releases && product.releases.map((rel: any) => (
                                <tr key={rel.id}>
                                    <td style={{ fontWeight: 800, color: '#212529' }}>{rel.version}</td>
                                    <td>{rel.type}</td>
                                    <td>{rel.date}</td>
                                    <td>
                                        <span className={`status-badge ${getBadgeClass(rel.status)}`}>
                                            {rel.status}
                                        </span>
                                    </td>
                                    <td style={{ textAlign: 'center' }}>
                                        <span className="action-dots">•••</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === 'clients' && <ClientMatrix />}
            {activeTab === 'settings' && <div>Settings Content placeholder...</div>}
            {activeTab === 'documentation' && <div>Documentation Content placeholder...</div>}
        </div>
    );
};