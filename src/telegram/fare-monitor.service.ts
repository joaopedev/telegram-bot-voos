import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { FlightMessageService } from '../flights/services/flight-message.service';
import { TrackedRouteCheckerService } from '../flights/services/tracked-route-checker.service';
import { TrackedRoutesService } from '../flights/services/tracked-routes.service';
import { TelegramClientService } from './telegram-client.service';

@Injectable()
export class FareMonitorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(FareMonitorService.name);
  private readonly jobName = 'fare-monitor-job';

  constructor(
    private readonly configService: ConfigService,
    private readonly schedulerRegistry: SchedulerRegistry,
    private readonly trackedRoutesService: TrackedRoutesService,
    private readonly trackedRouteCheckerService: TrackedRouteCheckerService,
    private readonly flightMessageService: FlightMessageService,
    private readonly telegramClientService: TelegramClientService,
  ) {}

  async onModuleInit(): Promise<void> {
    const cronExpression =
      this.configService.get<string>('FARE_CHECK_CRON') ?? '0 0 */6 * * *';
    const timeZone =
      this.configService.get<string>('APP_TIMEZONE') ?? 'America/Sao_Paulo';

    const job = new CronJob(
      cronExpression,
      () => {
        void this.runScheduledCheck();
      },
      null,
      false,
      timeZone,
    );

    this.schedulerRegistry.addCronJob(this.jobName, job);
    job.start();
    this.logger.log(
      `Monitor de tarifas agendado com cron "${cronExpression}" em ${timeZone}.`,
    );

    if (this.configService.get<boolean>('RUN_CHECK_ON_BOOT')) {
      void this.runScheduledCheck();
    }
  }

  onModuleDestroy(): void {
    try {
      const job = this.schedulerRegistry.getCronJob(this.jobName);
      job.stop();
      this.schedulerRegistry.deleteCronJob(this.jobName);
    } catch (error) {
      this.logger.warn('Cron do monitor nao precisou ser removido.');
    }
  }

  async runScheduledCheck(): Promise<void> {
    const routes = await this.trackedRoutesService.findEnabled();
    if (!routes.length) {
      return;
    }

    this.logger.log(`Iniciando varredura de ${routes.length} rota(s).`);

    for (const route of routes) {
      try {
        const outcome = await this.trackedRouteCheckerService.checkRoute(route);
        if (!outcome.shouldNotify || !outcome.quote.available) {
          continue;
        }

        await this.telegramClientService.sendMessage(
          route.chatId,
          this.flightMessageService.formatScheduledAlert(
            outcome.route,
            outcome.quote,
            outcome.notificationReason,
          ),
        );
        await this.trackedRoutesService.markNotified(route.id, outcome.quote.price);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Erro desconhecido';
        this.logger.error(`Falha ao monitorar a rota #${route.id}: ${message}`);
      }
    }
  }
}
