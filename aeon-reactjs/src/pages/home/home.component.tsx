/* eslint-disable prettier/prettier */
import React, { memo } from 'react';
import { ResponsiveBar } from '@nivo/bar';
import { ResponsiveLine } from '@nivo/line';
import { ResponsivePie } from '@nivo/pie';
import {
    ALARM_DISTRIBUTION_DATA,
    RESOURCE_USAGE_DATA,
    SERVICE_AVAILABILITY_DATA,
    DAILY_INCIDENT_VOLUME,
    INCIDENT_TREND_DATA,
} from './home.config';

const CHART_THEME = {
    background: 'transparent',
    textColor: '#64748b',
    fontSize: 11,
    fontFamily: "'Inter', system-ui, sans-serif",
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
            background: '#1e293b',
            border: 'none',
            borderRadius: '8px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
            padding: '8px 12px',
            fontFamily: "'Inter', system-ui, sans-serif",
            fontSize: '12px',
            color: '#f8fafc',
        },
    },
};

export const AlarmPieChart = memo(() => (
    <ResponsivePie
        data={ALARM_DISTRIBUTION_DATA}
        theme={CHART_THEME}
        margin={{ top: 12, right: 20, bottom: 12, left: 20 }}
        innerRadius={0.6}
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

export const ServiceAvailabilityBar = memo(() => (
    <ResponsiveBar
        data={SERVICE_AVAILABILITY_DATA}
        theme={CHART_THEME}
        keys={['availability']}
        indexBy="service"
        margin={{ top: 12, right: 20, bottom: 48, left: 100 }}
        padding={0.35}
        layout="horizontal"
        valueScale={{ type: 'linear', min: 99.0, max: 100 }}
        colors={({ data }: { data: { availability: number } }) =>
            data.availability >= 99.95 ? '#10b981' : data.availability >= 99.8 ? '#f59e0b' : '#ef4444'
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
        enableGridX={true}
        enableGridY={false}
        enableLabel={false}
        motionConfig="gentle"
    />
));

export const ResourceBarChart = memo(() => (
    <ResponsiveBar
        data={RESOURCE_USAGE_DATA}
        theme={CHART_THEME}
        keys={['tasks', 'cost']}
        indexBy="resource"
        margin={{ top: 20, right: 20, bottom: 52, left: 48 }}
        padding={0.32}
        groupMode="grouped"
        valueScale={{ type: 'linear' }}
        indexScale={{ type: 'band', round: true }}
        colors={['#6366f1', '#f59e0b']}
        borderRadius={4}
        axisBottom={{ legend: 'Resource Type', legendPosition: 'middle', legendOffset: 40 }}
        axisLeft={{ tickSize: 0, tickPadding: 6 }}
        enableGridY={true}
        labelSkipWidth={14}
        labelSkipHeight={14}
        motionConfig="gentle"
        legends={[
            {
                dataFrom: 'keys',
                anchor: 'top-right',
                direction: 'row',
                translateY: -18,
                itemWidth: 70,
                itemHeight: 14,
                itemTextColor: '#64748b',
                symbolSize: 9,
                symbolShape: 'circle',
                effects: [{ on: 'hover', style: { itemTextColor: '#1e293b' } }],
            },
        ]}
    />
));

export const IncidentVolumeChart = memo(() => (
    <ResponsiveBar
        data={DAILY_INCIDENT_VOLUME}
        theme={CHART_THEME}
        keys={['count', 'warnings']}
        indexBy="day"
        margin={{ top: 20, right: 20, bottom: 52, left: 48 }}
        padding={0.32}
        groupMode="stacked"
        valueScale={{ type: 'linear' }}
        indexScale={{ type: 'band', round: true }}
        colors={['#ef4444', '#f59e0b']}
        borderRadius={4}
        axisBottom={{ legend: 'Day of Week', legendPosition: 'middle', legendOffset: 40 }}
        axisLeft={{ tickSize: 0, tickPadding: 6 }}
        enableGridY={true}
        labelSkipWidth={12}
        labelSkipHeight={12}
        motionConfig="gentle"
        legends={[
            {
                dataFrom: 'keys',
                anchor: 'top-right',
                direction: 'row',
                translateY: -18,
                itemWidth: 80,
                itemHeight: 14,
                itemTextColor: '#64748b',
                symbolSize: 9,
                symbolShape: 'circle',
                effects: [{ on: 'hover', style: { itemTextColor: '#1e293b' } }],
            },
        ]}
    />
));

export const ThroughputLineChart = memo(() => (
    <ResponsiveLine
        data={INCIDENT_TREND_DATA}
        theme={CHART_THEME}
        margin={{ top: 20, right: 24, bottom: 52, left: 48 }}
        xScale={{ type: 'point' }}
        yScale={{ type: 'linear', min: 0, max: 'auto', stacked: false }}
        curve="monotoneX"
        axisBottom={{ legend: 'Day of Week', legendOffset: 40, legendPosition: 'middle' }}
        axisLeft={{ tickSize: 0, tickPadding: 6 }}
        enableGridX={false}
        enableGridY={true}
        colors={['#6366f1', '#f59e0b', '#10b981']}
        lineWidth={2.5}
        enableArea={true}
        areaOpacity={0.08}
        pointSize={6}
        pointColor="#ffffff"
        pointBorderWidth={2.5}
        pointBorderColor={{ from: 'serieColor' }}
        useMesh={true}
        motionConfig="gentle"
        legends={[
            {
                anchor: 'top-right',
                direction: 'row',
                translateY: -18,
                itemWidth: 90,
                itemHeight: 14,
                itemTextColor: '#64748b',
                symbolSize: 9,
                symbolShape: 'circle',
                effects: [{ on: 'hover', style: { itemTextColor: '#1e293b' } }],
            },
        ]}
    />
));