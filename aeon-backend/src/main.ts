/**
 * Application Bootstrap
 *
 * Order matters:
 *  1. initObservability() — hooks into Node.js before anything loads
 *  2. NestFactory.create() — boots the app with OTel already capturing
 *  3. app.listen() — starts HTTP server, triggers onModuleInit hooks
 *  4. initPrometheus() — starts the dedicated metrics server
 */
import { initObservability } from './instrumentation';
initObservability();

import { NestFactory } from '@nestjs/core';
import { ValidationPipe, NestApplicationOptions } from '@nestjs/common';
import config from './config/config';
import { AppModule } from './app.module';
import { Logger } from './global/logger/logger';
import { initPrometheus, initMiddleware } from './main-utils';
import { HttpExceptionFilter } from './global/exceptions/exceptions-filter';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

class App {
  public static async bootstrap() {
    const appOptions: NestApplicationOptions = { cors: true, logger: false };
    const app = await NestFactory.create(AppModule, appOptions);
    const logger = app.get(Logger);

    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    app.useGlobalFilters(new HttpExceptionFilter());
    app.setGlobalPrefix('api/v2');

    const swaggerConfig = new DocumentBuilder()
      .setTitle('Aeon Monitoring API')
      .setDescription('Core API for monitoring infrastructure alarms and event history.')
      .setVersion('2.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/v2/docs', app, document);

    initMiddleware(app);

    await app.listen(config().app.port, () => {
      logger.info(`Application Listening on Port: ${config().app.port}`, { origin: 'system' });
    });

    initPrometheus(logger);
  }
}

App.bootstrap();
