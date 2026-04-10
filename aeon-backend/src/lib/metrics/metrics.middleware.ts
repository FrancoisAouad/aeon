import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { httpRequestsInFlight } from './metrics.config';

@Injectable()
export class MetricsMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    const method = req.method;
    httpRequestsInFlight.inc({ method });

    _res.on('finish', () => {
      httpRequestsInFlight.dec({ method });
    });

    next();
  }
}
