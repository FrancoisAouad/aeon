/* eslint-disable prettier/prettier */
import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight, Server, Globe, Users, X, Cpu, HardDrive, Clock, TrendingUp, Eye } from 'lucide-react';
import { ClientRowProps, EnvironmentRowProps, Resource, ResourceDetailDrawerProps, ResourceRowProps } from './client-matrix.interface';
import { getStatusClasses } from './client-matrix.service';
import { ClientsService } from './client.service';
import { EToastType } from '../../global/global.enums';
import { showToast } from '../../utils/common-utils';
import './client-matrix.css';

const DetailCard: React.FC<{ icon: React.FC<any>, label: string, value: string | undefined }> = ({ icon: Icon, label, value }) => (
    <div className="detail-card">
        <div className="label">
            <Icon className="w-4 h-4" />
            <span>{label}</span>
        </div>
        <p className="value">{value || 'N/A'}</p>
    </div>
);

const ResourceDetailDrawer: React.FC<ResourceDetailDrawerProps> = ({ resource, onClose }) => {
    if (!resource) {
        return <div className="resource-detail-drawer"></div>;
    }

    const statusClasses = getStatusClasses(resource.status || 'Healthy');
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
                                {/* Added fallback {} to prevent crash if DB metadata is null */}
                                {Object.entries(resource.metadata || {}).length > 0 ? (
                                    Object.entries(resource.metadata || {}).map(([key, value]) => (
                                        <li key={key} className="flex justify-between">
                                            <span className="font-medium text-gray-800">{key}:</span>
                                            <span className="truncate">{String(value)}</span>
                                        </li>
                                    ))
                                ) : (
                                    <li className="text-gray-400 italic">No metadata available.</li>
                                )}
                            </ul>
                        </div>

                        <div className="cost-estimate">
                            <h4>
                                <TrendingUp className="w-5 h-5 mr-2" />
                                Monthly Cost Estimate
                            </h4>
                            <p className="cost-value">${(resource.cost || 0).toFixed(2)}</p>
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
            <td className="w-[15%]">{resource.compute || '-'}</td>
            <td className="w-[15%]">{resource.storage || '-'}</td>
            <td className="w-[15%] hidden sm:table-cell">{resource.uptime || '-'}</td>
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
                    title="View Resource Details"
                >
                    <Eye size={20} className="detail-icon" />
                </button>
            </td>
        </tr>
    );
};

const EnvironmentRow: React.FC<EnvironmentRowProps> = ({ environment, onViewDetails }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    const resources = environment.resources || [];
    const isCritical = resources.some((r: any) => r.status === 'Critical');
    const isWarning = resources.some((r: any) => r.status === 'Warning') && !isCritical;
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
                <td className="w-[15%]">{environment.release || '-'}</td>
                <td className="w-[15%]">{environment.upgrade_date || environment.upgrade_date || '-'}</td>
                <td className="w-[15%]">{resources.length}</td>
                <td className="w-[20%]">
                    <span className={`inline-block w-2.5 h-2.5 rounded-full mr-2 ${statusClass.replace('status-badge--', 'bg-status-')}`}></span>
                    {envStatus}
                </td>
                <td className="w-[15%] text-right">
                    <span className={`status-badge ${statusClass}`}>{environment.type}</span>
                </td>
            </tr>

            {isExpanded && resources.length > 0 && (
                <tr>
                    <td colSpan={7} className="p-0 border-b-4 border-indigo-100">
                        <div className="nested-content">
                            <h4 className="text-lg font-semibold mb-3 text-gray-700">Resources:</h4>
                            <div className="overflow-x-auto">
                                <table className="resource-table w-full">
                                    <thead>
                                        <tr>
                                            <th className="text-left">Resource Name</th>
                                            <th className="text-left">Type</th>
                                            <th className="text-left">Compute</th>
                                            <th className="text-left">Storage</th>
                                            <th className="text-left hidden sm:table-cell">Uptime</th>
                                            <th className="text-center">Status</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {resources.map((resource: any) => (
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

    const environments = client.environments || [];
    const allResources = environments.flatMap((e: any) => e.resources || []);

    const criticalCount = allResources.filter((r: any) => r.status === 'Critical').length;
    const warningCount = allResources.filter((r: any) => r.status === 'Warning').length;

    const overallStatus: 'Healthy' | 'Warning' | 'Critical' =
        criticalCount > 0 ? 'Critical' : (warningCount > 0 ? 'Warning' : 'Healthy');

    const { className: statusClass, icon: StatusIcon } = getStatusClasses(overallStatus);

    return (
        <>
            <tr className="client-row" onClick={() => setIsExpanded(!isExpanded)}>
                <td className="w-[30%] cursor-pointer">
                    <div className="client-info flex items-center gap-2">
                        {isExpanded ? <ChevronDown className="w-5 h-5 text-gray-500" /> : <ChevronRight className="w-5 h-5 text-gray-500" />}
                        <Users className="w-5 h-5 text-indigo-500" />
                        <span className="name font-semibold text-gray-800">{client.name}</span>
                    </div>
                </td>
                <td className="w-[15%] text-gray-600">{environments.length}</td>
                <td className="w-[15%] text-gray-600">{allResources.length}</td>
                <td className="w-[25%]">
                    <span className={`status-badge ${statusClass}`}>
                        {StatusIcon}
                        {criticalCount > 0 ? `${criticalCount} Critical` : (warningCount > 0 ? `${warningCount} Warning` : 'Healthy')}
                    </span>
                </td>
            </tr>

            {isExpanded && environments.length > 0 && (
                <tr>
                    <td colSpan={4} className="p-0 border-b-4 border-indigo-100 bg-gray-50">
                        <div className="nested-content p-4">
                            <h4 className="text-sm font-bold tracking-wider text-gray-500 uppercase mb-3">Environments</h4>
                            <div className="overflow-x-auto bg-white rounded-lg shadow-sm border border-gray-100">
                                <table className="environment-table w-full">
                                    <thead className="bg-gray-50 border-b border-gray-100 text-xs text-gray-500 uppercase">
                                        <tr>
                                            <th className="text-left p-3">Name</th>
                                            <th className="text-left p-3">Region</th>
                                            <th className="text-left p-3">Release</th>
                                            <th className="text-left p-3">Upgrade Date</th>
                                            <th className="text-left p-3">Resources</th>
                                            <th className="text-left p-3">Status</th>
                                            <th className="text-right p-3">Type</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {environments.map((env: any) => (
                                            <EnvironmentRow key={env.id} environment={env} onViewDetails={onViewDetails} />
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </td>
                </tr>
            )}
            {isExpanded && environments.length === 0 && (
                <tr>
                    <td colSpan={4} className="p-4 text-center text-gray-400 italic bg-gray-50">
                        No environments configured for this client.
                    </td>
                </tr>
            )}
        </>
    );
};

// THE FIX: Component now accepts productId as an optional prop
export const ClientMatrix: React.FC<{ productId?: string }> = ({ productId }) => {
    const [clients, setClients] = useState<any[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [selectedResource, setSelectedResource] = useState<Resource | null>(null);

    useEffect(() => {
        fetchClients();
        // THE FIX: Re-fetch if productId changes
    }, [productId]);

    const fetchClients = async () => {
        setLoading(true);
        try {
            // THE FIX: Pass productId to the service API call
            const result = await ClientsService.getAll({
                page: 1,
                limit: 100,
                productId: productId
            });

            if (result && result.data) {
                setClients(result.data);
            } else if (Array.isArray(result)) {
                setClients(result);
            }
        } catch (error) {
            console.error("Client Matrix Sync Error:", error);
            showToast(EToastType.ERROR, 'Failed to map infrastructure data.');
        } finally {
            setLoading(false);
        }
    };

    const onViewDetails = (resource: Resource) => {
        setSelectedResource(resource);
    };

    if (loading) {
        return (
            <div className="client-matrix-container p-8 text-center text-gray-500 font-mono animate-pulse">
                <Server className="w-8 h-8 mx-auto mb-4 text-indigo-300" />
                Mapping Cloud Infrastructure...
            </div>
        );
    }

    return (
        <div className="client-matrix-container">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Infrastructure Matrix</h1>
                </div>

            </div>

            {clients.length === 0 ? (
                <div className="p-12 text-center bg-white rounded-lg border border-gray-200 text-gray-500">
                    No client infrastructure data found in the database.
                </div>
            ) : (
                <div className="client-matrix-table-wrapper bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <table className="client-matrix-table w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="text-left p-4 font-semibold text-gray-600">Client Name</th>
                                <th className="text-left p-4 font-semibold text-gray-600">Environments</th>
                                <th className="text-left p-4 font-semibold text-gray-600">Total Resources</th>
                                <th className="text-left p-4 font-semibold text-gray-600">Overall Health</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {clients.map(client => (
                                <ClientRow key={client.id} client={client} onViewDetails={onViewDetails} />
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <ResourceDetailDrawer
                resource={selectedResource}
                onClose={() => setSelectedResource(null)}
            />
        </div>
    );
};