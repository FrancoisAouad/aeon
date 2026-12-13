import { Module } from '@nestjs/common';
import { OauthService } from './oauth.service.js';
import { GoogleStrategy } from './strategy/google.strategy.js';
import { FacebookStrategy } from './strategy/facebook.strategy.js';

@Module({
  providers: [OauthService, FacebookStrategy, GoogleStrategy],
  exports: [OauthService],
})
export class OauthModule {}
