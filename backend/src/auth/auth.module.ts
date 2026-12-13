import { Module } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { AuthRepository } from './auth.repository.js';
import { OauthModule } from './oauth/oauth.module.js';
import { UserModule } from './user/user.module.js';

@Module({
  controllers: [AuthController],
  imports: [OauthModule, UserModule],
  providers: [AuthService, AuthRepository],
})
export class AuthModule {}
