import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { httpRequestsInFlight } from './prometheus/prometheus.config.js';

@Injectable()
export class ObservabilityMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const method = req.method;
    httpRequestsInFlight.inc({ method });

    res.on('finish', () => {
      httpRequestsInFlight.dec({ method });
    });

    next();
  }
}
