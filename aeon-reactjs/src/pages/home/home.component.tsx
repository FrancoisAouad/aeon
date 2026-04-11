import React, { memo } from 'react';
import { ResponsiveBar } from '@nivo/bar';
import { ResponsiveLine } from '@nivo/line';
import { ResponsivePie } from '@nivo/pie';
import type { AlarmDistribution, ResourceUsage, TrendSeries, AvailabilityEntry, VolumeEntry } from './home.types';

const CHART_THEME = {
    background: 'transparent',
    textColor: '#64748b',
    fontSize: 11,
    fontFamily: "'DM Sans', system-ui, sans-serif",
    axis: {
        domain: { line: { stroke: '#e2e8f0', strokeWidth: 1 } },
        ticks: {
            line: { stroke: '#e2e8f0', strokeWidth: 1 },
            text: { fill: '#94a3b8', fontSize: 11 },
        },
        legend: { text: { fill: '#64748b', fontSize: 11, fontWeight: 600 } },
    },
    grid: { line: { stroke: '#f1f5f9', strokeWidth: 1 } },
    legends: { text: { fill: '#64748b', fontSize: 11 } },
    tooltip: {
        container: {
            background: '#0f172a',
            border: 'none',
            borderRadius: '8px',
            padding: '10px 14px',
            color: '#f8fafc',
            fontSize: '12px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
        },
    },
} as const;

const LEGEND_BASE = {
    direction: 'row' as const,
    translateY: -18,
    itemWidth: 80,
    itemHeight: 14,
    symbolSize: 9,
    symbolShape: 'circle' as const,
};

const COLORS = {
    indigo: '#6366f1',
    amber: '#f59e0b',
    green: '#10b981',
    red: '#ef4444',
} as const;

export const AlarmPieChart = memo<{ data: AlarmDistribution[] }>(({ data }) => (
    <ResponsivePie
        data={data}
        theme={CHART_THEME}
        margin={{ top: 12, right: 20, bottom: 12, left: 20 }}
        innerRadius={0.62}
        padAngle={1.5}
        cornerRadius={4}
        colors={{ datum: 'data.color' }}
        enableArcLinkLabels={false}
        arcLabel={({ value }) => `${value}`}
        arcLabelsTextColor="#ffffff"
        arcLabelsSkipAngle={14}
        motionConfig="gentle"
        legends={[]}
    />
));
AlarmPieChart.displayName = 'AlarmPieChart';

export const ServiceAvailabilityBar = memo<{ data: AvailabilityEntry[] }>(({ data }) => (
    <ResponsiveBar
        data={data}
        theme={CHART_THEME}
        keys={['availability']}
        indexBy="service"
        margin={{ top: 12, right: 20, bottom: 48, left: 100 }}
        padding={0.35}
        layout="horizontal"
        valueScale={{ type: 'linear', min: 99.0, max: 100 }}
        colors={({ data }: any) =>
            data.availability >= 99.95 ? COLORS.green : data.availability >= 99.8 ? COLORS.amber : COLORS.red
        }
        borderRadius={4}
        axisLeft={{ tickSize: 0, tickPadding: 10 }}
        axisBottom={{
            legend: 'Availability %',
            legendPosition: 'middle',
            legendOffset: 40,
            format: (v) => `${v}%`,
            tickValues: 4,
        }}
        enableGridX
        enableGridY={false}
        enableLabel={false}
        motionConfig="gentle"
    />
));
ServiceAvailabilityBar.displayName = 'ServiceAvailabilityBar';

export const ResourceBarChart = memo<{ data: ResourceUsage[] }>(({ data }) => (
    <ResponsiveBar
        data={data}
        theme={CHART_THEME}
        keys={['tasks', 'cost']}
        indexBy="resource"
        margin={{ top: 20, right: 20, bottom: 52, left: 48 }}
        padding={0.32}
        groupMode="grouped"
        colors={[COLORS.indigo, COLORS.amber]}
        borderRadius={4}
        axisBottom={{ legend: 'Resource Type', legendPosition: 'middle', legendOffset: 40 }}
        axisLeft={{ tickSize: 0, tickPadding: 6 }}
        enableGridY
        motionConfig="gentle"
        legends={[{ ...LEGEND_BASE, dataFrom: 'keys', anchor: 'top-right' }]}
    />
));
ResourceBarChart.displayName = 'ResourceBarChart';

export const IncidentVolumeChart = memo<{ data: VolumeEntry[] }>(({ data }) => (
    <ResponsiveBar
        data={data}
        theme={CHART_THEME}
        keys={['count', 'warnings']}
        indexBy="day"
        margin={{ top: 20, right: 20, bottom: 52, left: 48 }}
        padding={0.32}
        groupMode="stacked"
        colors={[COLORS.red, COLORS.amber]}
        borderRadius={4}
        axisBottom={{ legend: 'Day of Week', legendPosition: 'middle', legendOffset: 40 }}
        axisLeft={{ tickSize: 0, tickPadding: 6 }}
        enableGridY
        motionConfig="gentle"
        legends={[{ ...LEGEND_BASE, dataFrom: 'keys', anchor: 'top-right' }]}
    />
));
IncidentVolumeChart.displayName = 'IncidentVolumeChart';

export const ThroughputLineChart = memo<{ data: TrendSeries[] }>(({ data }) => (
    <ResponsiveLine
        data={data}
        theme={CHART_THEME}
        margin={{ top: 20, right: 24, bottom: 52, left: 48 }}
        xScale={{ type: 'point' }}
        yScale={{ type: 'linear', min: 0, max: 'auto', stacked: false }}
        curve="monotoneX"
        axisBottom={{ legend: 'Timeline', legendOffset: 40, legendPosition: 'middle' }}
        axisLeft={{ tickSize: 0, tickPadding: 6 }}
        enableGridX={false}
        enableGridY
        colors={[COLORS.indigo, COLORS.amber, COLORS.green]}
        lineWidth={2.5}
        enableArea
        areaOpacity={0.06}
        pointSize={6}
        pointColor="#ffffff"
        pointBorderWidth={2.5}
        pointBorderColor={{ from: 'serieColor' }}
        useMesh
        motionConfig="gentle"
        legends={[{ ...LEGEND_BASE, anchor: 'top-right', itemWidth: 90 }]}
    />
));
ThroughputLineChart.displayName = 'ThroughputLineChart';