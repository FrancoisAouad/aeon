import { Zap, TrendingUp, Info } from 'lucide-react';
import './client-matrix.css'
export const getStatusClasses = (status: 'Healthy' | 'Warning' | 'Critical') => {
    switch (status) {
        case 'Healthy':
            return { className: 'status-badge--healthy', icon: <Zap className="w-4 h-4" /> };
        case 'Warning':
            return { className: 'status-badge--warning', icon: <TrendingUp className="w-4 h-4" /> };
        case 'Critical':
            return { className: 'status-badge--critical', icon: <Info className="w-4 h-4" /> };
    }
};