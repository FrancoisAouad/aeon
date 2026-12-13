import { join } from 'node:path';
import { createKeyv } from '@keyv/redis';
import { JwtModule } from '@nestjs/jwt';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import config from './config/config.js';
import { Logger } from './global/logger/logger.js';
import { AuthModule } from './auth/auth.module.js';
import { AuthService } from './auth/auth.service.js';
import { UserService } from './auth/user/user.service.js';
import { MailModule } from './utils/nodemailer.module.js';
import { AuthRepository } from './auth/auth.repository.js';
import { PrismaModule } from './lib/prisma/prisma.module.js';
import { HealthModule } from './lib/health/health.module.js';
import { AlarmsModule } from './alarms/alarms.module.js';
import { PrismaService } from './lib/prisma/prisma.service.js';
import { LoggerModule } from './global/logger/logger.module.js';
import { GlobalMiddleware } from './global/global.middleware.js';
import { InventoriesModule } from './inventories/inventories.module.js';
import { ProductsModule } from './products/products.module.js';
import { ReleasesModule } from './releases/releases.module.js';
import { ClientsModule } from './clients/clients.module.js';
import { DashboardsModule } from './dashboards/dashboards.module.js';
import { ObservabilityModule } from './lib/observability/observability.module.js';
import { ObservabilityInterceptor } from './lib/observability/observability.interceptor.js';
import { ObservabilityMiddleware } from './lib/observability/observability.middleware.js';

@Module({
  providers: [
    AuthService,
    AuthRepository,
    UserService,
    Logger,
    PrismaService,
    {
      provide: APP_INTERCEPTOR,
      useClass: ObservabilityInterceptor,
    },
  ],
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [config],
      ...(config().app.nodeEnv.toLowerCase() === 'integration' ? { envFilePath: join(process.cwd(), `.env.integration`) } : {}),
    }),
    JwtModule.register({ global: true }),
    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: () => ({
        stores: [createKeyv(`redis://${config().cache.host}:${config().cache.port}`)],
      }),
    }),
    HttpModule.register({
      timeout: 5000,
      maxRedirects: 5,
    }),
    LoggerModule,
    PrismaModule,
    ObservabilityModule,
    AuthModule,
    MailModule,
    HealthModule,
    AlarmsModule,
    InventoriesModule,
    ProductsModule,
    ReleasesModule,
    ClientsModule,
    DashboardsModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(ObservabilityMiddleware).forRoutes('*');
    consumer.apply(GlobalMiddleware).forRoutes('*');
  }
}
