import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import {
    ChevronDown,
    ChevronRight,
    Server,
    Globe,
    Users,
    X,
    Cpu,
    HardDrive,
    Clock,
    TrendingUp,
    Eye,
} from 'lucide-react';
import type {
    Client,
    Resource,
    Environment,
    ClientRowProps,
    EnvironmentRowProps,
    ResourceRowProps,
    ResourceDetailDrawerProps,
    ResourceStatus,
} from './client-matrix.interface';
import { getStatusConfig, deriveStatus } from './client-matrix.utils';
import { ClientsService } from './client-matrix.service';
import { EToastType } from '../../global/global.enums';
import { showToast } from '../../utils/common-utils';
import './client-matrix.scss';

// ─── Detail Card ──────────────────────────────────────────────────────────────
const DetailCard = memo<{ icon: React.FC<any>; label: string; value: string | undefined }>(
    ({ icon: Icon, label, value }) => (
        <div className="detail-card">
            <div className="detail-card__label">
                <Icon size={16} />
                <span>{label}</span>
            </div>
            <p className="detail-card__value">{value || 'N/A'}</p>
        </div>
    ),
);
DetailCard.displayName = 'DetailCard';

// ─── Resource Detail Drawer ───────────────────────────────────────────────────
const ResourceDetailDrawer = memo<ResourceDetailDrawerProps>(({ resource, onClose }) => {
    if (!resource) return null;

    const status = getStatusConfig(resource.status);
    const metaEntries = Object.entries(resource.metadata || {});

    return (
        <div className="drawer drawer--open">
            <div className="drawer__overlay" onClick={onClose} role="presentation" />

            <aside className="drawer__panel" role="dialog" aria-label={`Details for ${resource.serverName}`}>
                <div className="drawer__header">
                    <div>
                        <h2 className="drawer__title">{resource.serverName}</h2>
                        <span className={`badge ${status.className}`}>
                            {status.icon} {resource.status}
                        </span>
                    </div>
                    <button className="drawer__close" onClick={onClose} type="button" aria-label="Close">
                        <X size={18} />
                    </button>
                </div>

                <div className="drawer__content">
                    <div className="detail-card-grid">
                        <DetailCard icon={Cpu} label="Compute" value={resource.compute} />
                        <DetailCard icon={HardDrive} label="Storage" value={resource.storage} />
                        <DetailCard icon={Globe} label="IP Address" value={resource.ipAddress} />
                        <DetailCard icon={Clock} label="Uptime" value={resource.uptime} />
                    </div>

                    <div className="drawer__section">
                        <h3 className="drawer__section-title">Metadata & Configuration</h3>
                        <div className="metadata-list">
                            {metaEntries.length > 0 ? (
                                metaEntries.map(([key, value]) => (
                                    <div key={key} className="metadata-list__item">
                                        <span className="metadata-list__key">{key}</span>
                                        <span className="metadata-list__value">{String(value)}</span>
                                    </div>
                                ))
                            ) : (
                                <p className="metadata-list__empty">No metadata available.</p>
                            )}
                        </div>
                    </div>

                    <div className="cost-card">
                        <div className="cost-card__header">
                            <TrendingUp size={18} />
                            Monthly Cost Estimate
                        </div>
                        <p className="cost-card__value">${(resource.cost || 0).toFixed(2)}</p>
                        <p className="cost-card__note">Based on last 30 days usage.</p>
                    </div>
                </div>
            </aside>
        </div>
    );
});
ResourceDetailDrawer.displayName = 'ResourceDetailDrawer';

// ─── Resource Row ─────────────────────────────────────────────────────────────
const ResourceRow = memo<ResourceRowProps>(({ resource, onViewDetails }) => {
    const status = getStatusConfig(resource.status);

    return (
        <tr className="matrix-table__row matrix-table__row--resource">
            <td className="matrix-table__cell matrix-table__cell--name">{resource.serverName}</td>
            <td className="matrix-table__cell">{resource.type}</td>
            <td className="matrix-table__cell">{resource.compute || '—'}</td>
            <td className="matrix-table__cell">{resource.storage || '—'}</td>
            <td className="matrix-table__cell matrix-table__cell--hide-sm">{resource.uptime || '—'}</td>
            <td className="matrix-table__cell matrix-table__cell--center">
                <span className={`badge ${status.className}`}>
                    {status.icon} {resource.status}
                </span>
            </td>
            <td className="matrix-table__cell matrix-table__cell--actions">
                <button
                    className="view-btn"
                    onClick={() => onViewDetails(resource)}
                    type="button"
                    aria-label={`View ${resource.serverName} details`}
                >
                    <Eye size={16} />
                </button>
            </td>
        </tr>
    );
});
ResourceRow.displayName = 'ResourceRow';

// ─── Environment Row ──────────────────────────────────────────────────────────
const EnvironmentRow = memo<EnvironmentRowProps>(({ environment, onViewDetails }) => {
    const [expanded, setExpanded] = useState(false);

    const resources = environment.resources || [];
    const envStatus = deriveStatus(resources);
    const status = getStatusConfig(envStatus);
    const Chevron = expanded ? ChevronDown : ChevronRight;

    const toggle = useCallback(() => setExpanded((prev) => !prev), []);

    return (
        <>
            <tr className="matrix-table__row matrix-table__row--env" onClick={toggle}>
                <td className="matrix-table__cell">
                    <div className="matrix-table__expandable">
                        <Chevron size={14} />
                        <Server size={14} />
                        <span>{environment.name}</span>
                        <span className="matrix-table__type-label">({environment.type})</span>
                    </div>
                </td>
                <td className="matrix-table__cell">{environment.region}</td>
                <td className="matrix-table__cell">{environment.release || '—'}</td>
                <td className="matrix-table__cell">{environment.upgrade_date || '—'}</td>
                <td className="matrix-table__cell">{resources.length}</td>
                <td className="matrix-table__cell">
                    <span className={`badge ${status.className}`}>
                        {status.icon} {envStatus}
                    </span>
                </td>
                <td className="matrix-table__cell matrix-table__cell--actions">
                    <span className={`badge ${status.className}`}>{environment.type}</span>
                </td>
            </tr>

            {expanded && resources.length > 0 && (
                <tr>
                    <td colSpan={7} className="matrix-table__nested-cell">
                        <div className="matrix-table__nested">
                            <h4 className="matrix-table__nested-title">Resources</h4>
                            <div className="matrix-table__nested-scroll">
                                <table className="matrix-table matrix-table--inner">
                                    <thead>
                                        <tr>
                                            <th className="matrix-table__head">Resource Name</th>
                                            <th className="matrix-table__head">Type</th>
                                            <th className="matrix-table__head">Compute</th>
                                            <th className="matrix-table__head">Storage</th>
                                            <th className="matrix-table__head matrix-table__head--hide-sm">Uptime</th>
                                            <th className="matrix-table__head matrix-table__head--center">Status</th>
                                            <th className="matrix-table__head" />
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {resources.map((r) => (
                                            <ResourceRow key={r.id} resource={r} onViewDetails={onViewDetails} />
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </td>
                </tr>
            )}
        </>
    );
});
EnvironmentRow.displayName = 'EnvironmentRow';

// ─── Client Row ───────────────────────────────────────────────────────────────
const ClientRow = memo<ClientRowProps>(({ client, onViewDetails }) => {
    const [expanded, setExpanded] = useState(false);

    const environments = client.environments || [];

    const { allResources, criticalCount, warningCount, overallStatus } = useMemo(() => {
        const all = environments.flatMap((e) => e.resources || []);
        const critical = all.filter((r) => r.status === 'Critical').length;
        const warning = all.filter((r) => r.status === 'Warning').length;
        const overall: ResourceStatus = critical > 0 ? 'Critical' : warning > 0 ? 'Warning' : 'Healthy';
        return { allResources: all, criticalCount: critical, warningCount: warning, overallStatus: overall };
    }, [environments]);

    const status = getStatusConfig(overallStatus);
    const Chevron = expanded ? ChevronDown : ChevronRight;

    const statusLabel = criticalCount > 0
        ? `${criticalCount} Critical`
        : warningCount > 0
            ? `${warningCount} Warning`
            : 'Healthy';

    const toggle = useCallback(() => setExpanded((prev) => !prev), []);

    return (
        <>
            <tr className="matrix-table__row matrix-table__row--client" onClick={toggle}>
                <td className="matrix-table__cell">
                    <div className="matrix-table__expandable">
                        <Chevron size={16} />
                        <Users size={16} className="matrix-table__icon--accent" />
                        <span className="matrix-table__client-name">{client.name}</span>
                    </div>
                </td>
                <td className="matrix-table__cell">{environments.length}</td>
                <td className="matrix-table__cell">{allResources.length}</td>
                <td className="matrix-table__cell">
                    <span className={`badge ${status.className}`}>
                        {status.icon} {statusLabel}
                    </span>
                </td>
            </tr>

            {expanded && environments.length > 0 && (
                <tr>
                    <td colSpan={4} className="matrix-table__nested-cell">
                        <div className="matrix-table__nested">
                            <h4 className="matrix-table__nested-title">Environments</h4>
                            <div className="matrix-table__nested-scroll">
                                <table className="matrix-table matrix-table--inner">
                                    <thead>
                                        <tr>
                                            <th className="matrix-table__head">Name</th>
                                            <th className="matrix-table__head">Region</th>
                                            <th className="matrix-table__head">Release</th>
                                            <th className="matrix-table__head">Upgrade Date</th>
                                            <th className="matrix-table__head">Resources</th>
                                            <th className="matrix-table__head">Status</th>
                                            <th className="matrix-table__head" />
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {environments.map((env) => (
                                            <EnvironmentRow key={env.id} environment={env} onViewDetails={onViewDetails} />
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </td>
                </tr>
            )}

            {expanded && environments.length === 0 && (
                <tr>
                    <td colSpan={4} className="matrix-table__empty-nested">
                        No environments configured for this client.
                    </td>
                </tr>
            )}
        </>
    );
});
ClientRow.displayName = 'ClientRow';

// ─── Empty State ──────────────────────────────────────────────────────────────
const MatrixEmpty = memo(() => (
    <div className="matrix-empty">
        <div className="matrix-empty__icon">
            <Server size={32} />
        </div>
        <p className="matrix-empty__text">No client infrastructure data found</p>
        <p className="matrix-empty__sub">Data will appear here once clients and environments are configured.</p>
    </div>
));
MatrixEmpty.displayName = 'MatrixEmpty';

// ─── Skeleton ─────────────────────────────────────────────────────────────────
const MatrixSkeleton = memo(() => (
    <div className="matrix-skeleton">
        {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="skeleton-line skeleton-line--row" style={{ animationDelay: `${i * 60}ms` }} />
        ))}
    </div>
));
MatrixSkeleton.displayName = 'MatrixSkeleton';

// ─── Client Matrix ────────────────────────────────────────────────────────────
export const ClientMatrix: React.FC<{ productId?: string }> = ({ productId }) => {
    const [clients, setClients] = useState<Client[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedResource, setSelectedResource] = useState<Resource | null>(null);

    const fetchClients = useCallback(async () => {
        setLoading(true);
        try {
            const result = await ClientsService.getAll({
                page: 1,
                limit: 100,
                productId,
            });

            if (result?.data) {
                setClients(result.data);
            } else if (Array.isArray(result)) {
                setClients(result);
            }
        } catch (error) {
            console.error('Client matrix fetch error:', error);
            showToast(EToastType.ERROR, 'Failed to load infrastructure data.');
        } finally {
            setLoading(false);
        }
    }, [productId]);

    useEffect(() => {
        fetchClients();
    }, [fetchClients]);

    const handleViewDetails = useCallback((resource: Resource) => {
        setSelectedResource(resource);
    }, []);

    const handleCloseDrawer = useCallback(() => {
        setSelectedResource(null);
    }, []);

    return (
        <div className="client-matrix">
            <header className="client-matrix__header">
                <h2 className="client-matrix__title">Infrastructure Matrix</h2>
            </header>

            {loading ? (
                <MatrixSkeleton />
            ) : clients.length === 0 ? (
                <MatrixEmpty />
            ) : (
                <div className="table-card">
                    <table className="matrix-table">
                        <thead>
                            <tr>
                                <th className="matrix-table__head">Client Name</th>
                                <th className="matrix-table__head">Environments</th>
                                <th className="matrix-table__head">Total Resources</th>
                                <th className="matrix-table__head">Overall Health</th>
                            </tr>
                        </thead>
                        <tbody>
                            {clients.map((client) => (
                                <ClientRow key={client.id} client={client} onViewDetails={handleViewDetails} />
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <ResourceDetailDrawer resource={selectedResource} onClose={handleCloseDrawer} />
        </div>
    );
};