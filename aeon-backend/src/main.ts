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
    /* Application setup */
    const appOptions: NestApplicationOptions = { cors: true, logger: false };
    const app = await NestFactory.create(AppModule, appOptions);
    const logger = app.get(Logger);
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    app.useGlobalFilters(new HttpExceptionFilter());
    // TODO: google auth callback only works without versioning
    app.setGlobalPrefix('api/v2');

    const swaggerConfig = new DocumentBuilder()
      .setTitle('Aeon Monitoring API')
      .setDescription('Core API for monitoring infrastructure alarms and event history.')
      .setVersion('2.0')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/v2/docs', app, document);
    /* Initialize Prometheus server */

    /* Initialize Middleware */
    initMiddleware(app);
    process.setMaxListeners(0);
    /* Start Application */
    await app.listen(config().app.port, () => {
      logger.info(`Application Listening on Port: ${config().app.port}`, { origin: 'system' });
    });

    initPrometheus(logger);
  }
}

App.bootstrap();
