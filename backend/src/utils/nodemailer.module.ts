import { Global, Module } from '@nestjs/common';
import { MailService } from './nodemailer.service.js';

@Global()
@Module({
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
