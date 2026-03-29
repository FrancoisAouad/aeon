/* eslint-disable prettier/prettier */
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../lib/prisma/prisma.service';

@Injectable()
export class DashboardsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * @function getKpis - Fetches top-level counter metrics
   */
  async getKpis() {
    const activeIncidents = await this.prisma.incident.count({
      where: { status: { in: ['OPEN', 'ACKNOWLEDGED'] } },
    });

    const totalResources = await this.prisma.resource.count();

    const criticalAlarms = await this.prisma.alarm.count({
      where: { severity: 'CRITICAL', state: 'ALARM' },
    });

    const inventoryAgg = await this.prisma.inventory.aggregate({
      _sum: { quantity: true, unitPrice: true },
    });

    return {
      activeIncidents,
      totalResources,
      criticalAlarms,
      inventoryValue: (inventoryAgg._sum.quantity || 0) * (inventoryAgg._sum.unitPrice || 0),
    };
  }

  /**
   * @function getAlarmDistribution - Maps DB states to Pie Chart data
   */
  async getAlarmDistribution() {
    const groups = await this.prisma.alarm.groupBy({
      by: ['state'],
      _count: { _all: true },
    });

    const colorMap = {
      ALARM: '#dc3545',
      OK: '#28a745',
      INSUFFICIENT_DATA: '#ffc107',
      MAINTENANCE: '#007bff',
      DISABLED: '#6c757d',
    };

    return groups.map((g) => ({
      id: g.state,
      label: g.state,
      value: g._count._all,
      color: colorMap[g.state] || '#cbd5e0',
    }));
  }

  /**
   * @function getResourceUsage - Groups infrastructure by type for cost/task analysis
   */
  async getResourceUsage() {
    const usage = await this.prisma.resource.groupBy({
      by: ['type'],
      _sum: { cost: true, taskCount: true },
    });

    return usage.map((u) => ({
      resource: u.type,
      tasks: u._sum.taskCount || 0,
      cost: u._sum.cost || 0,
    }));
  }

  /**
   * @function getIncidentTrends - Processes weekly trend data for line charts
   */
  async getIncidentTrends() {
    const twelveWeeksAgo = new Date();
    twelveWeeksAgo.setDate(twelveWeeksAgo.getDate() - 12 * 7);

    const incidents = await this.prisma.incident.findMany({
      where: {
        createdAt: { gte: twelveWeeksAgo },
      },
      select: { createdAt: true, type: true },
      orderBy: { createdAt: 'asc' },
    });

    const trends = {
      CRITICAL: new Map<string, number>(),
      WARNING: new Map<string, number>(),
    };

    for (const inc of incidents) {
      const weekLabel = `Week ${this.getWeekNumber(inc.createdAt)}`;
      if (trends[inc.type]) {
        const currentCount = trends[inc.type].get(weekLabel) || 0;
        trends[inc.type].set(weekLabel, currentCount + 1);
      }
    }

    return Object.keys(trends).map((key) => ({
      id: `${key.charAt(0).toUpperCase() + key.slice(1).toLowerCase()} Incidents`,
      data: Array.from(trends[key]).map(([x, y]) => ({ x, y })),
    }));
  }

  async getServiceAvailability() {
    const data = await this.prisma.serviceAvailability.groupBy({
      by: ['serviceName'],
      _avg: { availability: true },
      take: 10,
      orderBy: {
        _avg: {
          availability: 'asc',
        },
      },
    });

    return data.map((d) => ({
      service: d.serviceName,
      availability: parseFloat((d._avg.availability || 0).toFixed(3)),
    }));
  }

  /**
   * @function getDailyVolume - Aggregates incident volume for the last 7 days
   */
  async getDailyVolume() {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const lastWeekIncidents = await this.prisma.incident.findMany({
      where: { createdAt: { gte: weekAgo } },
      select: { createdAt: true, type: true },
    });

    const volumeMap = days.map((day) => ({ day, count: 0, warnings: 0 }));

    for (const inc of lastWeekIncidents) {
      const dayName = days[inc.createdAt.getDay()];
      const entry = volumeMap.find((v) => v.day === dayName);
      if (entry) {
        if (inc.type === 'CRITICAL') entry.count++;
        if (inc.type === 'WARNING') entry.warnings++;
      }
    }

    return volumeMap;
  }

  private getWeekNumber(date: Date): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  }
}
