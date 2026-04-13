import React, { useState, useEffect, useCallback, memo, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ProductsService } from '../products/products.service';
import { Product } from '../../global/global.interfaces';
import { EToastType } from '../../global/global.enums';
import { showToast } from '../../utils/common-utils';
import { ClientMatrix } from '../client-matrix/client-matrix';
import './product-detail.scss';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Release {
    id: string;
    version: string;
    type: string;
    date: string;
    status: string;
}

const TABS = ['pipeline', 'clients', 'documentation', 'settings'] as const;
type TabKey = (typeof TABS)[number];

const TAB_LABELS: Record<TabKey, string> = {
    pipeline: 'Releases',
    clients: 'Clients',
    documentation: 'Documentation',
    settings: 'Settings',
};

interface StatusConfig {
    className: string;
    icon: string;
}

const STATUS_MAP: Record<string, StatusConfig> = {
    'Released': { className: 'badge--success', icon: '●' },
    'Code Freeze': { className: 'badge--warning', icon: '■' },
    'In Development': { className: 'badge--info', icon: '◐' },
};

const DEFAULT_STATUS: StatusConfig = { className: 'badge--info', icon: '○' };

// ─── Back Button ──────────────────────────────────────────────────────────────
const BackButton = memo<{ onClick: () => void }>(({ onClick }) => (
    <button className="back-link" onClick={onClick} type="button">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
        </svg>
        Back to Products
    </button>
));
BackButton.displayName = 'BackButton';

// ─── Detail Skeleton ──────────────────────────────────────────────────────────
const DetailSkeleton = memo(() => (
    <div className="detail-page">
        <div className="skeleton-line skeleton-line--back" />
        <div className="detail-skeleton__header">
            <div>
                <div className="skeleton-line skeleton-line--heading" />
                <div className="skeleton-line skeleton-line--meta" />
            </div>
        </div>
        <div className="skeleton-line skeleton-line--tabs" />
        <div className="detail-skeleton__table">
            {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="skeleton-line skeleton-line--row" style={{ animationDelay: `${i * 80}ms` }} />
            ))}
        </div>
    </div>
));
DetailSkeleton.displayName = 'DetailSkeleton';

// ─── Release Row ──────────────────────────────────────────────────────────────
const ReleaseRow = memo<{ release: Release }>(({ release }) => {
    const status = STATUS_MAP[release.status] || DEFAULT_STATUS;

    return (
        <tr className="table__row">
            <td className="table__cell table__cell--version">{release.version}</td>
            <td className="table__cell table__cell--type">{release.type}</td>
            <td className="table__cell table__cell--date">{release.date}</td>
            <td className="table__cell">
                <span className={`badge ${status.className}`}>
                    {status.icon} {release.status}
                </span>
            </td>
            <td className="table__cell table__cell--actions">
                <button className="action-btn" type="button" aria-label="More actions">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="1" />
                        <circle cx="12" cy="5" r="1" />
                        <circle cx="12" cy="19" r="1" />
                    </svg>
                </button>
            </td>
        </tr>
    );
});
ReleaseRow.displayName = 'ReleaseRow';

// ─── Empty Tab Placeholder ────────────────────────────────────────────────────
const TabPlaceholder = memo<{ title: string; productName: string }>(({ title, productName }) => (
    <div className="tab-placeholder">
        <div className="tab-placeholder__icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
            </svg>
        </div>
        <p className="tab-placeholder__text">{title} for {productName}</p>
        <p className="tab-placeholder__sub">This section is under construction.</p>
    </div>
));
TabPlaceholder.displayName = 'TabPlaceholder';

// ─── Product Detail Page ──────────────────────────────────────────────────────
export const ProductDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<TabKey>('pipeline');

    const fetchProduct = useCallback(async (productId: string) => {
        setLoading(true);
        try {
            const result = await ProductsService.getOne(productId);
            setProduct(result?.id ? result : result?.data ?? null);
        } catch (error) {
            console.error('Product fetch error:', error);
            showToast(EToastType.ERROR, 'Asset not found in registry.');
            navigate('/products');
        } finally {
            setLoading(false);
        }
    }, [navigate]);

    useEffect(() => {
        if (id) fetchProduct(id);
    }, [id, fetchProduct]);

    const sortedReleases = useMemo(() => {
        if (!product?.releases?.length) return [];
        return [...product.releases].sort((a, b) =>
            b.version.localeCompare(a.version, undefined, { numeric: true }),
        );
    }, [product?.releases]);

    const handleBack = useCallback(() => navigate('/products'), [navigate]);

    if (loading) return <DetailSkeleton />;
    if (!product) return null;

    return (
        <div className="detail-page">
            <BackButton onClick={handleBack} />

            {/* ── Header ── */}
            <header className="detail-page__header">
                <div>
                    <h1 className="detail-page__title">{product.name}</h1>
                    <p className="detail-page__meta">
                        <span className="detail-page__meta-label">ID</span>
                        <span className="detail-page__meta-value">{product.id}</span>
                        <span className="detail-page__meta-dot">·</span>
                        <span className="detail-page__meta-label">Latest</span>
                        <span className="detail-page__meta-value">v{product.version}</span>
                    </p>
                </div>
                <button className="primary-btn" type="button">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    New Release
                </button>
            </header>

            {/* ── Tabs ── */}
            <nav className="tabs" aria-label="Product sections">
                {TABS.map((tab) => (
                    <button
                        key={tab}
                        className={`tabs__item${activeTab === tab ? ' tabs__item--active' : ''}`}
                        onClick={() => setActiveTab(tab)}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === tab}
                    >
                        {TAB_LABELS[tab]}
                    </button>
                ))}
            </nav>

            {/* ── Tab Content ── */}
            {activeTab === 'pipeline' && (
                <div className="table-card">
                    {sortedReleases.length > 0 ? (
                        <table className="table">
                            <thead>
                                <tr>
                                    <th className="table__head" style={{ width: '25%' }}>Version</th>
                                    <th className="table__head" style={{ width: '15%' }}>Type</th>
                                    <th className="table__head" style={{ width: '20%' }}>Date</th>
                                    <th className="table__head" style={{ width: '20%' }}>Status</th>
                                    <th className="table__head" style={{ width: '20%', textAlign: 'center' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sortedReleases.map((rel) => (
                                    <ReleaseRow key={rel.id} release={rel} />
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <div className="table-card__empty">
                            No releases recorded for this asset.
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'clients' && <ClientMatrix productId={product.id} />}
            {activeTab === 'documentation' && <TabPlaceholder title="Documentation" productName={product.name} />}
            {activeTab === 'settings' && <TabPlaceholder title="Configuration" productName={product.name} />}
        </div>
    );
};