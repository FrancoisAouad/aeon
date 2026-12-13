import { initObservability } from './instrumentation.js';
initObservability();

import { NestFactory } from '@nestjs/core';
import { ValidationPipe, NestApplicationOptions } from '@nestjs/common';
import config from './config/config.js';
import { AppModule } from './app.module.js';
import { Logger } from './global/logger/logger.js';
import { initPrometheus, initMiddleware } from './main-utils.js';
import { HttpExceptionFilter } from './global/exceptions/exceptions-filter.js';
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
