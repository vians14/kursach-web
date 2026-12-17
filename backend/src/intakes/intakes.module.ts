import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { IntakesController } from './intakes.controller';
import { IntakesService } from './intakes.service';

@Module({
  imports: [AuthModule],
  controllers: [IntakesController],
  providers: [IntakesService],
})
export class IntakesModule {}