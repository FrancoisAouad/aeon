import './home.scss';
import { AlarmPieChart, ServiceAvailabilityBar, ResourceBarChart, ThroughputLineChart, IncidentVolumeChart } from './home.component';

export const HomePage = () => {
  return (
    <div className="home-page-wrapper">
      <h1 className="page-header-title">Welcome, Francois</h1>
      <p className="page-description">Central Operational Dashboard</p>
      <div className="dashboard-grid">
        <div className="dashboard-card small-chart">
          <h2 className="card-title">Alarm State Distribution</h2>
          <div className="chart-area-small">
            <AlarmPieChart />
          </div>
        </div>

        <div className="dashboard-card small-chart">
          <h2 className="card-title">Service Availability (%)</h2>
          <div className="chart-area-small">
            <ServiceAvailabilityBar />
          </div>
        </div>

        <div className="dashboard-card small-chart">
          <h2 className="card-title">Cloud Resource Task/Cost</h2>
          <div className="chart-area-small">
            <ResourceBarChart />
          </div>
        </div>

        <div className="dashboard-card small-chart">
          <h2 className="card-title">Critical Incident Trend</h2>
          <div className="chart-area-small">
            <ThroughputLineChart />
          </div>
        </div>

        <div className="dashboard-card small-chart">
          <h2 className="card-title">Daily Incident Volume</h2>
          <div className="chart-area-small">
            <IncidentVolumeChart />
          </div>
        </div>

        <div className="dashboard-card kpi-card">
          <h2 className="card-title">Total Alarms Monitored</h2>
          <div className="kpi-value-large">
            <p>2,450</p>
          </div>
          <p className="kpi-subtext">Active monitoring streams</p>
        </div>
      </div>
    </div>
  );
};
