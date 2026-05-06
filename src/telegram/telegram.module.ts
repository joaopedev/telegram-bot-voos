import { Module } from '@nestjs/common';
import { FlightsModule } from '../flights/flights.module';
import { SettingsModule } from '../settings/settings.module';
import { FareMonitorService } from './fare-monitor.service';
import { TelegramClientService } from './telegram-client.service';
import { TelegramCommandsService } from './telegram-commands.service';

@Module({
  imports: [FlightsModule, SettingsModule],
  providers: [
    TelegramCommandsService,
    TelegramClientService,
    FareMonitorService,
  ],
  exports: [TelegramClientService],
})
export class TelegramModule {}
