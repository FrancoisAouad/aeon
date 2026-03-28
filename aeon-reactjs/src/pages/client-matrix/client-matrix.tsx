import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Server, Globe, Users, X, Cpu, HardDrive, Clock, TrendingUp, Eye } from 'lucide-react';
import { ClientRowProps, EnvironmentRowProps, Resource, ResourceDetailDrawerProps, ResourceRowProps } from './client-matrix.interface';
import { CLIENT_MATRIX_DATA } from './client-matrix.config';
import { getStatusClasses } from './client-matrix.service';
import './client-matrix.css';

const DetailCard: React.FC<{ icon: React.FC<any>, label: string, value: string }> = ({ icon: Icon, label, value }) => (
    <div className="detail-card">
        <div className="label">
            <Icon className="w-4 h-4" />
            <span>{label}</span>
        </div>
        <p className="value">{value}</p>
    </div>
);

const ResourceDetailDrawer: React.FC<ResourceDetailDrawerProps> = ({ resource, onClose }) => {
    const statusClasses = getStatusClasses(resource?.status || 'Healthy');

    if (!resource) {
        return <div className="resource-detail-drawer"></div>;
    }

    const drawerStateClass = resource ? 'resource-detail-drawer--open' : '';

    return (
        <div className={`resource-detail-drawer ${drawerStateClass}`}>
            <div className="overlay" onClick={onClose}></div>

            <div className="drawer-panel">
                <div className="h-full flex flex-col">
                    <div className="drawer-header">
                        <div>
                            <h2>{resource.serverName}</h2>
                            <span className={`status-badge ${statusClasses.className}`}>{resource.status}</span>
                        </div>
                        <button onClick={onClose} className="close-button">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="drawer-content space-y-8 overflow-y-auto">
                        <div className="detail-card-grid">
                            <DetailCard icon={Cpu} label="Compute" value={resource.compute} />
                            <DetailCard icon={HardDrive} label="Storage" value={resource.storage} />
                            <DetailCard icon={Globe} label="IP Address" value={resource.ipAddress} />
                            <DetailCard icon={Clock} label="Uptime" value={resource.uptime} />
                        </div>

                        <div className="space-y-4">
                            <h3 className="text-lg font-semibold border-b pb-2 text-gray-700">Metadata & Configuration</h3>
                            <ul className="space-y-2 text-sm text-gray-600 bg-gray-50 p-4 rounded-lg">
                                {Object.entries(resource.metadata).map(([key, value]) => (
                                    <li key={key} className="flex justify-between">
                                        <span className="font-medium text-gray-800">{key}:</span>
                                        <span className="truncate">{value}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="cost-estimate">
                            <h4>
                                <TrendingUp className="w-5 h-5 mr-2" />
                                Monthly Cost Estimate
                            </h4>
                            <p className="cost-value">${resource.cost.toFixed(2)}</p>
                            <p className="text-xs text-indigo-500 mt-1">Based on last 30 days usage.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const ResourceRow: React.FC<ResourceRowProps> = ({ resource, onViewDetails }) => {
    const statusClasses = getStatusClasses(resource.status);

    return (
        <tr className="resource-row">
            <td className="w-[25%]">{resource.serverName}</td>
            <td className="w-[10%]">{resource.type}</td>
            <td className="w-[15%]">{resource.compute}</td>
            <td className="w-[15%]">{resource.storage}</td>
            <td className="w-[15%] hidden sm:table-cell">{resource.uptime}</td>
            <td className="w-[10%] text-center">
                <span className={`status-badge ${statusClasses.className}`}>
                    {statusClasses.icon}
                    {resource.status}
                </span>
            </td>
            <td className="w-[10%] text-right">
                <button
                    onClick={() => onViewDetails(resource)}
                    className="action-button"
                >
                    <Eye size={20} className="detail-icon" />
                </button>
            </td>
        </tr>
    );
};

const EnvironmentRow: React.FC<EnvironmentRowProps> = ({ environment, onViewDetails }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    const isCritical = environment.resources.some(r => r.status === 'Critical');
    const isWarning = environment.resources.some(r => r.status === 'Warning') && !isCritical;
    const envStatus: 'Healthy' | 'Warning' | 'Critical' = isCritical ? 'Critical' : (isWarning ? 'Warning' : 'Healthy');
    const { className: statusClass } = getStatusClasses(envStatus);

    return (
        <>
            <tr className="environment-row" onClick={() => setIsExpanded(!isExpanded)}>
                <td className="w-[35%]">
                    <div className="env-info">
                        {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        <Server className="w-4 h-4" />
                        <span>{environment.name}</span>
                        <span className="type-label">({environment.type})</span>
                    </div>
                </td>
                <td className="w-[15%]">{environment.region}</td>
                <td className="w-[15%]">{environment.release}</td>
                <td className="w-[15%]">{environment.upgrade_date}</td>
                <td className="w-[15%]">{environment.resources.length}</td>
                <td className="w-[20%]">
                    <span className={`inline-block w-2.5 h-2.5 rounded-full mr-2 ${statusClass.replace('status-badge--', 'bg-status-')}`}></span>
                    {envStatus}
                </td>
                <td className="w-[15%] text-right">
                    <span className={`status-badge ${statusClass}`}>{environment.type}</span>
                </td>
            </tr>

            {isExpanded && (
                <tr>
                    <td colSpan={5} className="p-0 border-b-4 border-indigo-100">
                        <div className="nested-content">
                            <h4 className="text-lg font-semibold mb-3 text-gray-700">Resources:</h4>
                            <div className="overflow-x-auto">
                                <table className="resource-table">
                                    <thead>
                                        <tr>
                                            <th>Resource Name</th>
                                            <th>Type</th>
                                            <th>Compute</th>
                                            <th>Storage</th>
                                            <th className="hidden sm:table-cell">Uptime</th>
                                            <th>Status</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {environment.resources.map(resource => (
                                            <ResourceRow key={resource.id} resource={resource} onViewDetails={onViewDetails} />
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
};

const ClientRow: React.FC<ClientRowProps> = ({ client, onViewDetails }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    const allResources = client.environments.flatMap(e => e.resources);
    const criticalCount = allResources.filter(r => r.status === 'Critical').length;
    const warningCount = allResources.filter(r => r.status === 'Warning').length;

    const overallStatus: 'Healthy' | 'Warning' | 'Critical' =
        criticalCount > 0 ? 'Critical' : (warningCount > 0 ? 'Warning' : 'Healthy');

    const { className: statusClass, icon: StatusIcon } = getStatusClasses(overallStatus);

    return (
        <>
            <tr className="client-row">
                <td className="w-[30%]" onClick={() => setIsExpanded(!isExpanded)}>
                    <div className="client-info">
                        {isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                        <Users className="w-5 h-5" />
                        <span className="name">{client.name}</span>
                    </div>
                </td>
                <td className="w-[15%]">{client.environments.length}</td>
                <td className="w-[15%]">{allResources.length}</td>
                <td className="w-[25%]">
                    <span className={`status-badge ${statusClass}`}>
                        {StatusIcon}
                        {criticalCount > 0 ? `${criticalCount} Critical` : (warningCount > 0 ? `${warningCount} Warning` : 'Healthy')}
                    </span>
                </td>
            </tr>

            {isExpanded && (
                <tr>
                    <td colSpan={5} className="p-0 border-b-4 border-indigo-100">
                        <div className="nested-content">
                            <h4 className="text-lg font-semibold mb-3 text-gray-700">Environments:</h4>
                            <div className="overflow-x-auto">
                                <table className="environment-table">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Region</th>
                                            <th>Release</th>
                                            <th>Upgrade Date</th>
                                            <th>Resources</th>
                                            <th>Status</th>
                                            <th>Type</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {client.environments.map(env => (
                                            <EnvironmentRow key={env.id} environment={env} onViewDetails={onViewDetails} />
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
};

export const ClientMatrix: React.FC = () => {
    const [selectedResource, setSelectedResource] = useState<Resource | null>(null);

    const onViewDetails = (resource: Resource) => {
        setSelectedResource(resource);
    };

    return (
        <div className="client-matrix-container">
            <div className="client-matrix-table-wrapper">
                <table className="client-matrix-table">
                    <thead>
                        <tr>
                            <th>Client Name</th>
                            <th>Environments</th>
                            <th>Resources</th>
                            <th>Overall Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {CLIENT_MATRIX_DATA.map(client => (
                            <ClientRow key={client.id} client={client} onViewDetails={onViewDetails} />
                        ))}
                    </tbody>
                </table>
            </div>

            <ResourceDetailDrawer
                resource={selectedResource}
                onClose={() => setSelectedResource(null)}
            />
        </div>
    );
};
