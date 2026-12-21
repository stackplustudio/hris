import { Global, Module } from '@nestjs/common';
import { AccessService } from './access.service';
import { EmailService } from './email.service';
import { EncryptionService } from './encryption.service';
import { StorageService } from './storage.service';

@Global()
@Module({
  providers: [AccessService, EncryptionService, StorageService, EmailService],
  exports: [AccessService, EncryptionService, StorageService, EmailService],
})
export class CommonModule {}
