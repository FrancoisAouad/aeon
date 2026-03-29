/* eslint-disable prettier/prettier */
import React, { useState, useCallback, memo, useEffect } from 'react';
import './home.scss';
import { HomeService } from './home.service';
import {
  AlarmPieChart,
  ServiceAvailabilityBar,
  ResourceBarChart,
  ThroughputLineChart,
  IncidentVolumeChart,
} from './home.component';

// ─── Types ────────────────────────────────────────────────────────────────────
interface KpiConfig {
  id: string;
  label: string;
  value: string | number;
  sub: string;
  trend: 'up' | 'down' | 'flat';
  trendValue: string;
  accent: 'indigo' | 'amber' | 'green' | 'red';
}

const TIME_RANGES = ['1H', '6H', '24H', '7D', '30D'] as const;
type TimeRange = (typeof TIME_RANGES)[number];

// ─── KPI Card ─────────────────────────────────────────────────────────────────
const KpiCard = memo<KpiConfig & { index: number }>(({ label, value, sub, trend, trendValue, accent, index }) => (
  <div
    className={`kpi-card kpi-card--${accent}`}
    style={{ animationDelay: `${index * 50}ms` }}
    role="article"
    aria-label={`${label}: ${value}`}
  >
    <div className="kpi-card__top">
      <span className="kpi-card__label">{label}</span>
      <span className={`kpi-trend kpi-trend--${trend}`}>
        {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'} {trendValue}
      </span>
    </div>
    <div className="kpi-card__value">{value}</div>
    <div className="kpi-card__sub">{sub}</div>
  </div>
));

// ─── Chart Card ───────────────────────────────────────────────────────────────
interface ChartCardProps {
  title: string;
  subtitle?: string;
  badge?: { label: string; type: 'success' | 'warning' | 'danger' | 'info' };
  children: React.ReactNode;
  colSpan?: 1 | 2 | 3;
  chartHeight?: number;
  index?: number;
}

const ChartCard = memo<ChartCardProps>(({
  title, subtitle, badge, children, colSpan = 1, chartHeight = 240, index = 0,
}) => (
  <div
    className={`chart-card chart-card--span-${colSpan}`}
    style={{ animationDelay: `${(index + 4) * 55}ms` }}
    role="region"
    aria-label={title}
  >
    <div className="chart-card__header">
      <div>
        <h2 className="chart-card__title">{title}</h2>
        {subtitle && <p className="chart-card__sub">{subtitle}</p>}
      </div>
      {badge && <span className={`badge badge--${badge.type}`}>{badge.label}</span>}
    </div>
    <div className="chart-card__body" style={{ height: chartHeight }}>
      {children}
    </div>
  </div>
));

// ─── Home Page ────────────────────────────────────────────────────────────────
export const HomePage: React.FC = () => {
  const [activeRange, setActiveRange] = useState<TimeRange>('24H');
  const [data, setData] = useState<any>({
    stats: { activeIncidents: 0, totalResources: 0, criticalAlarms: 0, inventoryValue: 0 },
    alarms: [], usage: [], trends: [], availability: [], volume: []
  });

  useEffect(() => {
    const fetchAll = async () => {
      try {
        // Pass 'activeRange' as the argument to every method
        const [stats, alarms, usage, trends, availability, volume] = await Promise.all([
          HomeService.getStats(activeRange),
          HomeService.getAlarms(activeRange),
          HomeService.getUsage(activeRange),
          HomeService.getTrends(activeRange),
          HomeService.getAvailability(activeRange),
          HomeService.getVolume(activeRange)
        ]);

        setData({ stats, alarms, usage, trends, availability, volume });
      } catch (error) {
        console.error("Dashboard Refresh Error:", error);
      }
    };

    fetchAll();
  }, [activeRange]);

  const handleRange = useCallback((r: TimeRange) => setActiveRange(r), []);

  // Map dynamic backend data to KPI Configs
  const dynamicKpis: KpiConfig[] = [
    { id: 'alarms', label: 'Total Alarms', value: data.stats.criticalAlarms.toLocaleString(), sub: 'Active monitoring streams', trend: 'up', trendValue: '+3.2%', accent: 'indigo' },
    { id: 'incidents', label: 'Open Incidents', value: data.stats.activeIncidents, sub: 'Require immediate action', trend: 'down', trendValue: '-18%', accent: 'red' },
    { id: 'uptime', label: 'Total Resources', value: data.stats.totalResources.toLocaleString(), sub: 'Infrastructure count', trend: 'flat', trendValue: 'Stable', accent: 'green' },
    { id: 'cost', label: 'Inventory Value', value: `$${(data.stats.inventoryValue / 1000).toFixed(1)}K`, sub: 'Asset valuation', trend: 'up', trendValue: '+7.1%', accent: 'amber' },
  ];

  return (
    <div className="home-page">

      {/* ── Page title + time range ── */}
      <div className="home-page__topbar">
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
            >
              {r}
            </button>
          ))}
        </nav>
      </div>

      {/* ── KPI Row ── */}
      <section className="kpi-row" aria-label="Key metrics">
        {dynamicKpis.map((k, i) => <KpiCard key={k.id} {...k} index={i} />)}
      </section>

      {/* ── Charts Grid ── */}
      <section className="chart-grid" aria-label="Charts">

        {/* Row 1: Pie (1 col) + Service Availability (2 col) */}
        <ChartCard
          title="Alarm Distribution"
          subtitle="Current breakdown by severity"
          badge={{ label: '● Live', type: 'success' }}
          colSpan={1}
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

        {/* Row 2: Trend (1 col) + Volume (1 col) + Resource (1 col) */}
        <ChartCard
          title="Critical Incident Trend"
          subtitle="Rolling 7-day trajectory"
          badge={{ label: '↓ Improving', type: 'success' }}
          colSpan={1}
          chartHeight={240}
          index={2}
        >
          <ThroughputLineChart data={data.trends} />
        </ChartCard>

        <ChartCard
          title="Daily Incident Volume"
          subtitle="Incidents vs warnings this week"
          colSpan={1}
          chartHeight={240}
          index={3}
        >
          <IncidentVolumeChart data={data.volume} />
        </ChartCard>

        <ChartCard
          title="Cloud Resource Usage"
          subtitle="Task load vs cost by resource type"
          colSpan={1}
          chartHeight={240}
          index={4}
        >
          <ResourceBarChart data={data.usage} />
        </ChartCard>

      </section>
    </div>
  );
};