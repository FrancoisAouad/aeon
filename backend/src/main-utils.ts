import express from 'express';
import * as http from 'http';
import { INestApplication } from '@nestjs/common';
import helmet from 'helmet';
import { collectDefaultMetrics, register } from 'prom-client';
import config from './config/config.js';
import { Logger } from './global/logger/logger.js';

export const initPrometheus = (logger: Logger) => {
  collectDefaultMetrics();

  const metricsApp = express();

  metricsApp.get('/metrics', async (_req, res) => {
    try {
      res.set('Content-Type', register.contentType);
      res.end(await register.metrics());
    } catch (err) {
      res.status(500).end((err as Error).message);
    }
  });

  // Health check for the metrics server itself
  metricsApp.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const port = config().prometheus.port;
  http.createServer(metricsApp).listen(port, () => {
    logger.info(`Prometheus metrics server running on Port: ${port}`, { origin: 'metrics' });
  });
};

export const initMiddleware = (app: INestApplication) => {
  app.use(helmet());
};
