import React, { useState, useCallback, useMemo, memo } from 'react';
import './home.scss';
import { useDashboardData } from './home.hooks';
import {
  AlarmPieChart,
  ServiceAvailabilityBar,
  ResourceBarChart,
  ThroughputLineChart,
  IncidentVolumeChart,
} from './home.component';

// ─── Constants ────────────────────────────────────────────────────────────────
const TIME_RANGES = ['1H', '6H', '24H', '7D', '30D'] as const;
type TimeRange = (typeof TIME_RANGES)[number];

type Accent = 'indigo' | 'amber' | 'green' | 'red';
type Trend = 'up' | 'down' | 'flat';
type BadgeType = 'success' | 'warning' | 'danger' | 'info';

interface KpiConfig {
  id: string;
  label: string;
  value: string | number;
  sub: string;
  trend: Trend;
  trendValue: string;
  accent: Accent;
}

const TREND_ICONS: Record<Trend, string> = { up: '↑', down: '↓', flat: '→' };

// ─── KPI Card ─────────────────────────────────────────────────────────────────
const KpiCard = memo<KpiConfig & { index: number }>(
  ({ label, value, sub, trend, trendValue, accent, index }) => (
    <div
      className={`kpi-card kpi-card--${accent}`}
      style={{ animationDelay: `${index * 60}ms` }}
      role="article"
      aria-label={`${label}: ${value}`}
    >
      <div className="kpi-card__top">
        <span className="kpi-card__label">{label}</span>
        <span className={`kpi-trend kpi-trend--${trend}`}>
          {TREND_ICONS[trend]} {trendValue}
        </span>
      </div>
      <div className="kpi-card__value">{value}</div>
      <div className="kpi-card__sub">{sub}</div>
    </div>
  ),
);
KpiCard.displayName = 'KpiCard';

// ─── Chart Card ───────────────────────────────────────────────────────────────
interface ChartCardProps {
  title: string;
  subtitle?: string;
  badge?: { label: string; type: BadgeType };
  children: React.ReactNode;
  colSpan?: 1 | 2 | 3;
  chartHeight?: number;
  index?: number;
}

const ChartCard = memo<ChartCardProps>(
  ({ title, subtitle, badge, children, colSpan = 1, chartHeight = 240, index = 0 }) => (
    <div
      className={`chart-card chart-card--span-${colSpan}`}
      style={{ animationDelay: `${(index + 4) * 65}ms` }}
      role="region"
      aria-label={title}
    >
      <div className="chart-card__header">
        <div className="chart-card__header-text">
          <h2 className="chart-card__title">{title}</h2>
          {subtitle && <p className="chart-card__sub">{subtitle}</p>}
        </div>
        {badge && <span className={`badge badge--${badge.type}`}>{badge.label}</span>}
      </div>
      <div className="chart-card__body" style={{ height: chartHeight }}>
        {children}
      </div>
    </div>
  ),
);
ChartCard.displayName = 'ChartCard';

// ─── Skeleton Loader ──────────────────────────────────────────────────────────
const KpiSkeleton = memo(() => (
  <section className="kpi-row" aria-label="Loading metrics">
    {Array.from({ length: 4 }, (_, i) => (
      <div key={i} className="skeleton-card" style={{ animationDelay: `${i * 80}ms` }}>
        <div className="skeleton-line skeleton-line--sm" />
        <div className="skeleton-line skeleton-line--lg" />
        <div className="skeleton-line skeleton-line--sm" />
      </div>
    ))}
  </section>
));
KpiSkeleton.displayName = 'KpiSkeleton';

// ─── Error Banner ─────────────────────────────────────────────────────────────
const ErrorBanner = memo<{ message: string; onRetry: () => void }>(({ message, onRetry }) => (
  <div className="error-banner" role="alert">
    <span className="error-banner__icon">⚠</span>
    <p className="error-banner__text">{message}</p>
    <button className="error-banner__btn" onClick={onRetry} type="button">
      Retry
    </button>
  </div>
));
ErrorBanner.displayName = 'ErrorBanner';

// ─── Home Page ────────────────────────────────────────────────────────────────
export const HomePage: React.FC = () => {
  const [activeRange, setActiveRange] = useState<TimeRange>('24H');
  const { data, loading, error, refetch } = useDashboardData(activeRange);
  const handleRange = useCallback((r: TimeRange) => setActiveRange(r), []);

  const kpis = useMemo<KpiConfig[]>(
    () => [
      {
        id: 'alarms',
        label: 'Total Alarms',
        value: data.stats.criticalAlarms.toLocaleString(),
        sub: 'Active monitoring streams',
        trend: 'up',
        trendValue: '+3.2%',
        accent: 'indigo',
      },
      {
        id: 'incidents',
        label: 'Open Incidents',
        value: data.stats.activeIncidents,
        sub: 'Require immediate action',
        trend: 'down',
        trendValue: '-18%',
        accent: 'red',
      },
      {
        id: 'resources',
        label: 'Total Resources',
        value: data.stats.totalResources.toLocaleString(),
        sub: 'Infrastructure count',
        trend: 'flat',
        trendValue: 'Stable',
        accent: 'green',
      },
      {
        id: 'cost',
        label: 'Inventory Value',
        value: `$${(data.stats.inventoryValue / 1000).toFixed(1)}K`,
        sub: 'Asset valuation',
        trend: 'up',
        trendValue: '+7.1%',
        accent: 'amber',
      },
    ],
    [data.stats],
  );

  return (
    <div className="home-page">
      <header className="home-page__topbar">
        <div>
          <h1 className="home-page__title">Operational Dashboard</h1>
          <p className="home-page__subtitle">Central visibility across all monitored services</p>
        </div>
        <nav className="time-picker" aria-label="Time range">
          {TIME_RANGES.map((r) => (
            <button
              key={r}
              className={`time-picker__btn${activeRange === r ? ' time-picker__btn--active' : ''}`}
              onClick={() => handleRange(r)}
              aria-pressed={activeRange === r}
              type="button"
            >
              {r}
            </button>
          ))}
        </nav>
      </header>

      {error && <ErrorBanner message={error} onRetry={refetch} />}

      {loading ? (
        <KpiSkeleton />
      ) : (
        <section className="kpi-row" aria-label="Key metrics">
          {kpis.map((k, i) => (
            <KpiCard key={k.id} {...k} index={i} />
          ))}
        </section>
      )}

      <section className="chart-grid" aria-label="Charts">
        <ChartCard
          title="Alarm Distribution"
          subtitle="Current breakdown by severity"
          badge={{ label: '● Live', type: 'success' }}
          chartHeight={260}
          index={0}
        >
          <AlarmPieChart data={data.alarms} />
        </ChartCard>

        <ChartCard
          title="Service Availability"
          subtitle="SLA compliance — last 30 days"
          badge={{ label: `${data.availability.length} services`, type: 'info' }}
          colSpan={2}
          chartHeight={260}
          index={1}
        >
          <ServiceAvailabilityBar data={data.availability} />
        </ChartCard>

        <ChartCard
          title="Critical Incident Trend"
          subtitle="Rolling 7-day trajectory"
          badge={{ label: '↓ Improving', type: 'success' }}
          chartHeight={240}
          index={2}
        >
          <ThroughputLineChart data={data.trends} />
        </ChartCard>

        <ChartCard
          title="Daily Incident Volume"
          subtitle="Incidents vs warnings this week"
          chartHeight={240}
          index={3}
        >
          <IncidentVolumeChart data={data.volume} />
        </ChartCard>

        <ChartCard
          title="Cloud Resource Usage"
          subtitle="Task load vs cost by resource type"
          chartHeight={240}
          index={4}
        >
          <ResourceBarChart data={data.usage} />
        </ChartCard>
      </section>
    </div>
  );
};