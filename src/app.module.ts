import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';
import { validateEnv } from './config/env.validation';
import { FlightsModule } from './flights/flights.module';
import { HealthController } from './health.controller';
import { SettingsModule } from './settings/settings.module';
import { TelegramModule } from './telegram/telegram.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: validateEnv,
    }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const sslEnabled = Boolean(configService.get<boolean>('POSTGRES_SSL'));

        return {
          type: 'postgres' as const,
          host: configService.get<string>('POSTGRES_HOST'),
          port: configService.get<number>('POSTGRES_PORT'),
          username: configService.get<string>('POSTGRES_USER'),
          password: configService.get<string>('POSTGRES_PASSWORD'),
          database: configService.get<string>('POSTGRES_DATABASE'),
          autoLoadEntities: true,
          synchronize: false,
          migrationsRun: true,
          migrations: [join(__dirname, 'migrations/*{.ts,.js}')],
          ssl: sslEnabled ? { rejectUnauthorized: false } : false,
        };
      },
    }),
    SettingsModule,
    FlightsModule,
    TelegramModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
