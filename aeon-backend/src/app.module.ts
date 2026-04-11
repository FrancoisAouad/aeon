import { join } from 'lodash';
import { JwtModule } from '@nestjs/jwt';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import * as redisStore from 'cache-manager-redis-store';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import config from './config/config';
import { Logger } from './global/logger/logger';
import { AuthModule } from './auth/auth.module';
import { AuthService } from './auth/auth.service';
import { UserService } from './auth/user/user.service';
import { MailModule } from './utils/nodemailer.module';
import { AuthRepository } from './auth/auth.repository';
import { PrismaModule } from './lib/prisma/prisma.module';
import { HealthModule } from './lib/health/health.module';
import { AlarmsModule } from './alarms/alarms.module';
import { PrismaService } from './lib/prisma/prisma.service';
import { LoggerModule } from './global/logger/logger.module';
import { GlobalMiddleware } from './global/global.middleware';
import { InventoriesModule } from './inventories/inventories.module';
import { ProductsModule } from './products/products.module';
import { ReleasesModule } from './releases/releases.module';
import { ClientsModule } from './clients/clients.module';
import { DashboardsModule } from './dashboards/dashboards.module';
import { ObservabilityModule } from './lib/observability/observability.module';
import { ObservabilityInterceptor } from './lib/observability/observability.interceptor';
import { ObservabilityMiddleware } from './lib/observability/observability.middleware';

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
    CacheModule.register({
      isGlobal: true,
      store: redisStore,
      host: config().cache.host,
      port: config().cache.port,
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
