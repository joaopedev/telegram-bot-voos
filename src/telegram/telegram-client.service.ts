import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { TelegramError } from 'telegraf';
import { Telegraf } from 'telegraf';
import { TelegramCommandsService } from './telegram-commands.service';
import { TelegramTextContext } from './interfaces/telegram-text-context.interface';

@Injectable()
export class TelegramClientService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramClientService.name);
  private bot: Telegraf | null = null;

  constructor(
    private readonly telegramCommandsService: TelegramCommandsService,
  ) {}

  async onModuleInit(): Promise<void> {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) {
      this.logger.warn('TELEGRAM_BOT_TOKEN ausente. O bot nao sera iniciado.');
      return;
    }

    const bot = new Telegraf(token);

    bot.start((ctx) =>
      this.guard(async () =>
        this.telegramCommandsService.handleStart(ctx as TelegramTextContext),
      )(ctx),
    );
    bot.command('help', (ctx) =>
      this.guard(async () =>
        this.telegramCommandsService.handleHelp(ctx as TelegramTextContext),
      )(ctx),
    );
    bot.command('watch', (ctx) =>
      this.guard(async () =>
        this.telegramCommandsService.handleWatch(ctx as TelegramTextContext),
      )(ctx),
    );
    bot.command('watchround', (ctx) =>
      this.guard(async () =>
        this.telegramCommandsService.handleWatchRound(ctx as TelegramTextContext),
      )(ctx),
    );
    bot.command('watchfrom', (ctx) =>
      this.guard(async () =>
        this.telegramCommandsService.handleWatchFrom(ctx as TelegramTextContext),
      )(ctx),
    );
    bot.command('watchroundfrom', (ctx) =>
      this.guard(async () =>
        this.telegramCommandsService.handleWatchRoundFrom(
          ctx as TelegramTextContext,
        ),
      )(ctx),
    );
    bot.command('quote', (ctx) =>
      this.guard(async () =>
        this.telegramCommandsService.handleQuote(ctx as TelegramTextContext),
      )(ctx),
    );
    bot.command('list', (ctx) =>
      this.guard(async () =>
        this.telegramCommandsService.handleList(ctx as TelegramTextContext),
      )(ctx),
    );
    bot.command('check', (ctx) =>
      this.guard(async () =>
        this.telegramCommandsService.handleCheck(ctx as TelegramTextContext),
      )(ctx),
    );
    bot.command('pause', (ctx) =>
      this.guard(async () =>
        this.telegramCommandsService.handlePause(ctx as TelegramTextContext),
      )(ctx),
    );
    bot.command('resume', (ctx) =>
      this.guard(async () =>
        this.telegramCommandsService.handleResume(ctx as TelegramTextContext),
      )(ctx),
    );
    bot.command('remove', (ctx) =>
      this.guard(async () =>
        this.telegramCommandsService.handleRemove(ctx as TelegramTextContext),
      )(ctx),
    );
    bot.on('text', (ctx) =>
      this.guard(async () =>
        this.telegramCommandsService.handleFallback(ctx as TelegramTextContext),
      )(ctx),
    );
    bot.catch((error) => {
      const message =
        error instanceof TelegramError ? error.description : String(error);
      this.logger.error(`Erro no bot do Telegram: ${message}`);
    });

    await bot.launch();
    this.bot = bot;
    this.logger.log('Bot do Telegram iniciado em modo polling.');
  }

  onModuleDestroy(): void {
    this.bot?.stop('shutdown');
  }

  async sendMessage(chatId: string, text: string): Promise<void> {
    if (!this.bot) {
      this.logger.warn('Tentativa de envio sem bot inicializado.');
      return;
    }

    await this.bot.telegram.sendMessage(chatId, text);
  }

  private guard(
    handler: (ctx: TelegramTextContext) => Promise<void>,
  ): (ctx: unknown) => Promise<void> {
    return async (ctx: unknown) => {
      const typedContext = ctx as TelegramTextContext;
      try {
        await handler(typedContext);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Erro inesperado no comando.';
        this.logger.error(message);
        await typedContext.reply(message);
      }
    };
  }
}
