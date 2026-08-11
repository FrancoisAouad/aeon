/* eslint-disable prettier/prettier */
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../lib/prisma/prisma.service.js';

@Injectable()
export class DashboardsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Helper to convert UI range strings into Date objects
   */
  private getStartDate(range: string): Date {
    const now = new Date();
    switch (range) {
      case '1H':
        now.setHours(now.getHours() - 1);
        break;
      case '6H':
        now.setHours(now.getHours() - 6);
        break;
      case '24H':
        now.setHours(now.getHours() - 24);
        break;
      case '7D':
        now.setDate(now.getDate() - 7);
        break;
      case '30D':
        now.setDate(now.getDate() - 30);
        break;
      default:
        now.setDate(now.getDate() - 1);
    }
    return now;
  }

  async getKpis(range: string) {
    const startDate = this.getStartDate(range);

    const activeIncidents = await this.prisma.client.incident.count({
      where: {
        status: { in: ['OPEN', 'ACKNOWLEDGED'] },
        createdAt: { gte: startDate },
      },
    });

    const totalResources = await this.prisma.client.resource.count({
      where: { createdAt: { gte: startDate } },
    });

    const criticalAlarms = await this.prisma.client.alarm.count({
      where: {
        severity: 'CRITICAL',
        state: 'ALARM',
        createdAt: { gte: startDate },
      },
    });

    const inventoryAgg = await this.prisma.client.inventory.aggregate({
      where: { createdAt: { gte: startDate } },
      _sum: { quantity: true, unitPrice: true },
    });

    return {
      activeIncidents,
      totalResources,
      criticalAlarms,
      inventoryValue: (inventoryAgg._sum.quantity || 0) * (inventoryAgg._sum.unitPrice || 0),
    };
  }

  async getAlarmDistribution(range: string) {
    const groups = await this.prisma.client.alarm.groupBy({
      by: ['state'],
      where: { createdAt: { gte: this.getStartDate(range) } },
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

  async getResourceUsage(range: string) {
    const usage = await this.prisma.client.resource.groupBy({
      by: ['type'],
      where: { createdAt: { gte: this.getStartDate(range) } },
      _sum: { cost: true, taskCount: true },
    });

    return usage.map((u) => ({
      resource: u.type,
      tasks: u._sum.taskCount || 0,
      cost: u._sum.cost || 0,
    }));
  }

  async getIncidentTrends(range: string) {
    const startDate = this.getStartDate(range);

    const incidents = await this.prisma.client.incident.findMany({
      where: { createdAt: { gte: startDate } },
      select: { createdAt: true, type: true },
      orderBy: { createdAt: 'asc' },
    });

    const trends = {
      CRITICAL: new Map<string, number>(),
      WARNING: new Map<string, number>(),
    };

    for (const inc of incidents) {
      // Logic for labels: if range is < 24H, maybe use hours, otherwise weeks
      const label = range.includes('H') ? `${inc.createdAt.getHours()}:00` : `Week ${this.getWeekNumber(inc.createdAt)}`;

      const trendKey = inc.type as keyof typeof trends;
      if (trends[trendKey]) {
        const currentCount = trends[trendKey].get(label) || 0;
        trends[trendKey].set(label, currentCount + 1);
      }
    }

    return Object.keys(trends).map((key) => ({
      id: `${key.charAt(0).toUpperCase() + key.slice(1).toLowerCase()} Incidents`,
      data: Array.from(trends[key as keyof typeof trends]).map(([x, y]) => ({ x, y })),
    }));
  }

  async getServiceAvailability(range: string) {
    const data = await this.prisma.client.serviceAvailability.groupBy({
      by: ['serviceName'],
      where: { createdAt: { gte: this.getStartDate(range) } },
      _avg: { availability: true },
      take: 10,
      orderBy: { _avg: { availability: 'asc' } },
    });

    return data.map((d) => ({
      service: d.serviceName,
      availability: parseFloat((d._avg.availability || 0).toFixed(3)),
    }));
  }

  async getDailyVolume(range: string) {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const startDate = this.getStartDate(range);

    const incidents = await this.prisma.client.incident.findMany({
      where: { createdAt: { gte: startDate } },
      select: { createdAt: true, type: true },
    });

    const volumeMap = days.map((day) => ({ day, count: 0, warnings: 0 }));

    for (const inc of incidents) {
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
