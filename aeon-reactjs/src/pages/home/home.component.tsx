/* eslint-disable prettier/prettier */
import { ResponsiveBar } from '@nivo/bar';
import { ResponsiveLine } from '@nivo/line';
import { ResponsivePie } from '@nivo/pie';
import { ALARM_DISTRIBUTION_DATA, RESOURCE_USAGE_DATA, SERVICE_AVAILABILITY_DATA, DAILY_INCIDENT_VOLUME, INCIDENT_TREND_DATA } from './home.config';

export const AlarmPieChart = () => (
    <ResponsivePie
        data={ALARM_DISTRIBUTION_DATA}
        margin={{ top: 20, right: 80, bottom: 80, left: 80 }}
        innerRadius={0.5}
        padAngle={0.7}
        cornerRadius={3}
        colors={{ datum: 'data.color' }}
        enableArcLinkLabels={false}
        arcLabel={({ id, formattedValue }) => `${id}: ${formattedValue}`}
        legends={[{ anchor: 'bottom', direction: 'row', itemWidth: 100, itemHeight: 18, translateY: 50 }]}
    />
);

export const ResourceBarChart = () => (
    <ResponsiveBar
        data={RESOURCE_USAGE_DATA}
        keys={['tasks', 'cost']}
        indexBy="resource"
        margin={{ top: 20, right: 30, bottom: 50, left: 60 }}
        padding={0.3}
        valueScale={{ type: 'linear' }}
        indexScale={{ type: 'band', round: true }}
        colors={{ scheme: 'nivo' }}
        axisBottom={{ legend: 'Resource Type', legendPosition: 'middle', legendOffset: 32 }}
        legends={[
            {
                dataFrom: 'keys',
                anchor: 'bottom-right',
                direction: 'column',
                itemWidth: 100,
                itemHeight: 18,
            },
        ]}
    />
);

export const ServiceAvailabilityBar = () => (
    <ResponsiveBar
        data={SERVICE_AVAILABILITY_DATA}
        keys={['availability']}
        indexBy="service"
        margin={{ top: 20, right: 30, bottom: 50, left: 100 }}
        padding={0.3}
        layout="horizontal"
        valueScale={{ type: 'linear', min: 99.0 }}
        colors={({ data }) => (data.availability > 99.9 ? '#28a745' : '#ffc107')}
        borderColor={{ from: 'color', modifiers: [['darker', 1.6]] }}
        axisLeft={{ format: '.2f' }}
        axisBottom={{ legend: 'SLA %', legendPosition: 'middle', legendOffset: 40 }}
    />
);

export const IncidentVolumeChart = () => (
    <ResponsiveBar
        data={DAILY_INCIDENT_VOLUME}
        keys={['count', 'warnings']}
        indexBy="day"
        margin={{ top: 20, right: 130, bottom: 50, left: 60 }}
        padding={0.3}
        valueScale={{ type: 'linear' }}
        indexScale={{ type: 'band', round: true }}
        colors={['#dc3545', '#ffc107']}
        axisBottom={{ legend: 'Day of Week', legendPosition: 'middle', legendOffset: 32 }}
        legends={[
            {
                dataFrom: 'keys',
                anchor: 'bottom-right',
                direction: 'column',
                itemWidth: 100,
                itemHeight: 18,
                translateX: 120,
            },
        ]}
    />
);

export const ThroughputLineChart = () => (
    <ResponsiveLine
        data={INCIDENT_TREND_DATA}
        margin={{ top: 20, right: 50, bottom: 50, left: 60 }}
        xScale={{ type: 'point' }}
        yScale={{ type: 'linear', min: 0, max: 'auto' }}
        curve="monotoneX"
        axisBottom={{ legend: 'Day of Week', legendOffset: 36, legendPosition: 'middle' }}
        enableArea={true}
        pointSize={6}
        colors={{ scheme: 'paired' }}
        areaOpacity={0.6}
    />
);
