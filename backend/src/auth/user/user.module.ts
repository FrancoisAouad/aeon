import { Module } from '@nestjs/common';
import { AuthService } from '../auth.service.js';
import { UserService } from './user.service.js';
import { AuthRepository } from '../auth.repository.js';

@Module({
  providers: [AuthService, UserService, AuthRepository],
  exports: [UserService],
})
export class UserModule {}
