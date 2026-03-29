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

export const HomePage: React.FC = () => {
  const [activeRange, setActiveRange] = useState('24H');
  const [data, setData] = useState<any>({
    stats: { activeIncidents: 0, totalResources: 0, criticalAlarms: 0, inventoryValue: 0 },
    alarms: [], usage: [], trends: [], availability: [], volume: []
  });

  useEffect(() => {
    const fetchAll = async () => {
      const [stats, alarms, usage, trends, availability, volume] = await Promise.all([
        HomeService.getStats(),
        HomeService.getAlarms(),
        HomeService.getUsage(),
        HomeService.getTrends(),
        HomeService.getAvailability(),
        HomeService.getVolume()
      ]);
      setData({ stats, alarms, usage, trends, availability, volume });
    };
    fetchAll();
  }, []);

  const dynamicKpis = [
    { id: 'alarms', label: 'Total Alarms', value: data.stats.criticalAlarms, sub: 'Active monitoring streams', trend: 'up', trendValue: '+3.2%', accent: 'indigo' },
    { id: 'incidents', label: 'Open Incidents', value: data.stats.activeIncidents, sub: 'Require immediate action', trend: 'down', trendValue: '-18%', accent: 'red' },
    { id: 'uptime', label: 'Total Resources', value: data.stats.totalResources, sub: 'Infrastructure count', trend: 'flat', trendValue: 'Stable', accent: 'green' },
    { id: 'cost', label: 'Inventory Value', value: `$${(data.stats.inventoryValue / 1000).toFixed(1)}K`, sub: 'Asset valuation', trend: 'up', trendValue: '+7.1%', accent: 'amber' },
  ];

  return (
    <div className="home-page">
      <div className="home-page__topbar">
        <div>
          <h1 className="home-page__title">Operational Dashboard</h1>
          <p className="home-page__subtitle">Central visibility across all monitored services</p>
        </div>
      </div>

      <section className="kpi-row">
        {dynamicKpis.map((k, i) => (
          <div key={k.id} className={`kpi-card kpi-card--${k.accent}`} style={{ animationDelay: `${i * 50}ms` }}>
            <div className="kpi-card__top">
              <span className="kpi-card__label">{k.label}</span>
            </div>
            <div className="kpi-card__value">{k.value}</div>
            <div className="kpi-card__sub">{k.sub}</div>
          </div>
        ))}
      </section>

      <section className="chart-grid">
        <div className="chart-card chart-card--span-1">
          <h2 className="chart-card__title">Alarm Distribution</h2>
          <div className="chart-card__body" style={{ height: 260 }}><AlarmPieChart data={data.alarms} /></div>
        </div>
        <div className="chart-card chart-card--span-2">
          <h2 className="chart-card__title">Service Availability</h2>
          <div className="chart-card__body" style={{ height: 260 }}><ServiceAvailabilityBar data={data.availability} /></div>
        </div>
        <div className="chart-card chart-card--span-1">
          <h2 className="chart-card__title">Incident Trend</h2>
          <div className="chart-card__body" style={{ height: 240 }}><ThroughputLineChart data={data.trends} /></div>
        </div>
        <div className="chart-card chart-card--span-1">
          <h2 className="chart-card__title">Daily Volume</h2>
          <div className="chart-card__body" style={{ height: 240 }}><IncidentVolumeChart data={data.volume} /></div>
        </div>
        <div className="chart-card chart-card--span-1">
          <h2 className="chart-card__title">Resource Usage</h2>
          <div className="chart-card__body" style={{ height: 240 }}><ResourceBarChart data={data.usage} /></div>
        </div>
      </section>
    </div>
  );
};