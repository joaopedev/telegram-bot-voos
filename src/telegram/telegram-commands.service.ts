import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateTrackedRouteDto } from '../flights/dto/create-tracked-route.dto';
import { AirportAliasService } from '../flights/services/airport-alias.service';
import { FlightMessageService } from '../flights/services/flight-message.service';
import { FlightSearchService } from '../flights/services/flight-search.service';
import { TrackedRouteCheckerService } from '../flights/services/tracked-route-checker.service';
import { TrackedRoutesService } from '../flights/services/tracked-routes.service';
import { SettingsService } from '../settings/settings.service';
import { TelegramTextContext } from './interfaces/telegram-text-context.interface';

@Injectable()
export class TelegramCommandsService {
  constructor(
    private readonly configService: ConfigService,
    private readonly settingsService: SettingsService,
    private readonly airportAliasService: AirportAliasService,
    private readonly flightMessageService: FlightMessageService,
    private readonly flightSearchService: FlightSearchService,
    private readonly trackedRoutesService: TrackedRoutesService,
    private readonly trackedRouteCheckerService: TrackedRouteCheckerService,
  ) {}

  async handleStart(ctx: TelegramTextContext): Promise<void> {
    const access = await this.ensureAuthorized(ctx);
    if (!access.allowed) {
      return;
    }

    const defaultOrigin =
      this.configService.get<string>('DEFAULT_ORIGIN_IATA') ?? 'GRU';
    const prefix = access.bootstrapOwner
      ? 'Primeiro acesso autorizado. Este usuario virou o dono do bot.\n\n'
      : 'Bot pronto para monitorar voos.\n\n';

    await ctx.reply(`${prefix}${this.flightMessageService.formatHelp(defaultOrigin)}`);
  }

  async handleHelp(ctx: TelegramTextContext): Promise<void> {
    const access = await this.ensureAuthorized(ctx);
    if (!access.allowed) {
      return;
    }

    const defaultOrigin =
      this.configService.get<string>('DEFAULT_ORIGIN_IATA') ?? 'GRU';
    await ctx.reply(this.flightMessageService.formatHelp(defaultOrigin));
  }

  async handleWatch(ctx: TelegramTextContext): Promise<void> {
    const access = await this.ensureAuthorized(ctx);
    if (!access.allowed) {
      return;
    }

    const args = this.getCommandArgs(ctx.message.text);
    if (args.length < 2) {
      throw new BadRequestException(
        'Uso: /watch <destino> <data-ida YYYY-MM-DD> [preco-max]',
      );
    }

    const originIata =
      this.configService.get<string>('DEFAULT_ORIGIN_IATA') ?? 'GRU';
    const destination = this.airportAliasService.resolve(args[0]);
    const outboundDate = this.parseDate(args[1], 'data de ida');
    const maxPrice = this.parseOptionalPrice(args[2]);

    const route = await this.createRoute({
      originIata,
      destinationIata: destination.iata,
      destinationAlias: destination.label,
      outboundDate,
      returnDate: null,
      maxPrice,
      telegramUserId: access.userId,
      chatId: access.chatId,
    });

    await ctx.reply(this.flightMessageService.formatRouteCreated(route.route, route.quote));
  }

  async handleWatchRound(ctx: TelegramTextContext): Promise<void> {
    const access = await this.ensureAuthorized(ctx);
    if (!access.allowed) {
      return;
    }

    const args = this.getCommandArgs(ctx.message.text);
    if (args.length < 3) {
      throw new BadRequestException(
        'Uso: /watchround <destino> <data-ida YYYY-MM-DD> <data-volta YYYY-MM-DD> [preco-max]',
      );
    }

    const originIata =
      this.configService.get<string>('DEFAULT_ORIGIN_IATA') ?? 'GRU';
    const destination = this.airportAliasService.resolve(args[0]);
    const outboundDate = this.parseDate(args[1], 'data de ida');
    const returnDate = this.parseDate(args[2], 'data de volta');
    this.assertDateOrder(outboundDate, returnDate);
    const maxPrice = this.parseOptionalPrice(args[3]);

    const route = await this.createRoute({
      originIata,
      destinationIata: destination.iata,
      destinationAlias: destination.label,
      outboundDate,
      returnDate,
      maxPrice,
      telegramUserId: access.userId,
      chatId: access.chatId,
    });

    await ctx.reply(this.flightMessageService.formatRouteCreated(route.route, route.quote));
  }

  async handleWatchFrom(ctx: TelegramTextContext): Promise<void> {
    const access = await this.ensureAuthorized(ctx);
    if (!access.allowed) {
      return;
    }

    const args = this.getCommandArgs(ctx.message.text);
    if (args.length < 3) {
      throw new BadRequestException(
        'Uso: /watchfrom <origem> <destino> <data-ida YYYY-MM-DD> [preco-max]',
      );
    }

    const origin = this.airportAliasService.resolve(args[0]);
    const destination = this.airportAliasService.resolve(args[1]);
    const outboundDate = this.parseDate(args[2], 'data de ida');
    const maxPrice = this.parseOptionalPrice(args[3]);

    const route = await this.createRoute({
      originIata: origin.iata,
      destinationIata: destination.iata,
      destinationAlias: destination.label,
      outboundDate,
      returnDate: null,
      maxPrice,
      telegramUserId: access.userId,
      chatId: access.chatId,
    });

    await ctx.reply(this.flightMessageService.formatRouteCreated(route.route, route.quote));
  }

  async handleWatchRoundFrom(ctx: TelegramTextContext): Promise<void> {
    const access = await this.ensureAuthorized(ctx);
    if (!access.allowed) {
      return;
    }

    const args = this.getCommandArgs(ctx.message.text);
    if (args.length < 4) {
      throw new BadRequestException(
        'Uso: /watchroundfrom <origem> <destino> <data-ida YYYY-MM-DD> <data-volta YYYY-MM-DD> [preco-max]',
      );
    }

    const origin = this.airportAliasService.resolve(args[0]);
    const destination = this.airportAliasService.resolve(args[1]);
    const outboundDate = this.parseDate(args[2], 'data de ida');
    const returnDate = this.parseDate(args[3], 'data de volta');
    this.assertDateOrder(outboundDate, returnDate);
    const maxPrice = this.parseOptionalPrice(args[4]);

    const route = await this.createRoute({
      originIata: origin.iata,
      destinationIata: destination.iata,
      destinationAlias: destination.label,
      outboundDate,
      returnDate,
      maxPrice,
      telegramUserId: access.userId,
      chatId: access.chatId,
    });

    await ctx.reply(this.flightMessageService.formatRouteCreated(route.route, route.quote));
  }

  async handleQuote(ctx: TelegramTextContext): Promise<void> {
    const access = await this.ensureAuthorized(ctx);
    if (!access.allowed) {
      return;
    }

    const args = this.getCommandArgs(ctx.message.text);
    if (args.length < 3) {
      throw new BadRequestException(
        'Uso: /quote <origem> <destino> <data-ida YYYY-MM-DD> [data-volta YYYY-MM-DD]',
      );
    }

    const origin = this.airportAliasService.resolve(args[0]);
    const destination = this.airportAliasService.resolve(args[1]);
    const outboundDate = this.parseDate(args[2], 'data de ida');
    const returnDate = args[3]
      ? this.parseDate(args[3], 'data de volta')
      : null;

    if (returnDate) {
      this.assertDateOrder(outboundDate, returnDate);
    }

    const quote = await this.flightSearchService.quote({
      originIata: origin.iata,
      destinationIata: destination.iata,
      outboundDate,
      returnDate,
      adults: 1,
      currencyCode:
        this.configService.get<string>('DEFAULT_CURRENCY_CODE') ?? 'BRL',
      onlyNonStop: false,
    });

    await ctx.reply(
      this.flightMessageService.formatAdHocQuote(
        origin.iata,
        destination.iata,
        outboundDate,
        returnDate,
        quote,
      ),
    );
  }

  async handleList(ctx: TelegramTextContext): Promise<void> {
    const access = await this.ensureAuthorized(ctx);
    if (!access.allowed) {
      return;
    }

    const routes = await this.trackedRoutesService.findByUser(access.userId);
    await ctx.reply(this.flightMessageService.formatRoutesList(routes));
  }

  async handleCheck(ctx: TelegramTextContext): Promise<void> {
    const access = await this.ensureAuthorized(ctx);
    if (!access.allowed) {
      return;
    }

    const args = this.getCommandArgs(ctx.message.text);
    if (!args.length) {
      throw new BadRequestException('Uso: /check <id|all>');
    }

    if (args[0].toLowerCase() === 'all') {
      const routes = await this.trackedRoutesService.findByUser(access.userId);
      if (!routes.length) {
        await ctx.reply('Voce nao tem rotas para consultar.');
        return;
      }

      const chunks: string[] = [];
      for (const route of routes) {
        const outcome = await this.trackedRouteCheckerService.checkRoute(route);
        chunks.push(
          this.flightMessageService.formatRouteCheck(
            outcome.route,
            outcome.quote,
            outcome.notificationReason,
          ),
        );
      }

      await ctx.reply(chunks.join('\n\n'));
      return;
    }

    const routeId = this.parseRouteId(args[0]);
    const route = await this.trackedRoutesService.findOneForUser(
      routeId,
      access.userId,
    );
    const outcome = await this.trackedRouteCheckerService.checkRoute(route);
    await ctx.reply(
      this.flightMessageService.formatRouteCheck(
        outcome.route,
        outcome.quote,
        outcome.notificationReason,
      ),
    );
  }

  async handlePause(ctx: TelegramTextContext): Promise<void> {
    const access = await this.ensureAuthorized(ctx);
    if (!access.allowed) {
      return;
    }

    const routeId = this.parseRouteId(this.getSingleArg(ctx.message.text, '/pause <id>'));
    const route = await this.trackedRoutesService.setEnabled(
      routeId,
      access.userId,
      false,
    );
    await ctx.reply(`Rota pausada.\n${this.flightMessageService.formatRouteLine(route)}`);
  }

  async handleResume(ctx: TelegramTextContext): Promise<void> {
    const access = await this.ensureAuthorized(ctx);
    if (!access.allowed) {
      return;
    }

    const routeId = this.parseRouteId(
      this.getSingleArg(ctx.message.text, '/resume <id>'),
    );
    const route = await this.trackedRoutesService.setEnabled(
      routeId,
      access.userId,
      true,
    );
    await ctx.reply(`Rota reativada.\n${this.flightMessageService.formatRouteLine(route)}`);
  }

  async handleRemove(ctx: TelegramTextContext): Promise<void> {
    const access = await this.ensureAuthorized(ctx);
    if (!access.allowed) {
      return;
    }

    const routeId = this.parseRouteId(
      this.getSingleArg(ctx.message.text, '/remove <id>'),
    );
    await this.trackedRoutesService.remove(routeId, access.userId);
    await ctx.reply(`Rota #${routeId} removida.`);
  }

  async handleFallback(ctx: TelegramTextContext): Promise<void> {
    const access = await this.ensureAuthorized(ctx, true);
    if (!access.allowed) {
      return;
    }

    if (ctx.message.text.startsWith('/')) {
      await ctx.reply('Comando nao reconhecido. Use /help para ver a lista.');
      return;
    }

    await ctx.reply('Use /help para ver os comandos disponiveis.');
  }

  private async createRoute(
    params: Omit<CreateTrackedRouteDto, 'adults' | 'currencyCode' | 'onlyNonStop'>,
  ) {
    const route = await this.trackedRoutesService.create({
      ...params,
      adults: 1,
      currencyCode:
        this.configService.get<string>('DEFAULT_CURRENCY_CODE') ?? 'BRL',
      onlyNonStop: false,
    });

    return this.trackedRouteCheckerService.checkRoute(route);
  }

  private async ensureAuthorized(
    ctx: TelegramTextContext,
    silent = false,
  ): Promise<{ allowed: true; userId: string; chatId: string; bootstrapOwner: boolean } | { allowed: false }> {
    const userId = String(ctx.from?.id ?? '');
    const chatId = String(ctx.chat?.id ?? '');
    const configuredUserId =
      this.configService.get<string>('TELEGRAM_ALLOWED_USER_ID')?.trim() ?? '';
    const bootstrapEnabled =
      this.configService.get<boolean>('ALLOW_OWNER_BOOTSTRAP') ?? true;

    if (!userId || !chatId) {
      if (!silent) {
        await ctx.reply('Nao consegui identificar o usuario da conversa.');
      }

      return { allowed: false };
    }

    if (configuredUserId) {
      if (configuredUserId !== userId) {
        if (!silent) {
          await ctx.reply('Este bot esta restrito ao usuario configurado.');
        }

        return { allowed: false };
      }

      await this.settingsService.rememberOwnerChat(chatId);
      return { allowed: true, userId, chatId, bootstrapOwner: false };
    }

    const persistedOwnerId = await this.settingsService.getOwnerUserId();
    if (!persistedOwnerId) {
      if (!bootstrapEnabled) {
        if (!silent) {
          await ctx.reply(
            'Nenhum dono configurado. Preencha TELEGRAM_ALLOWED_USER_ID no .env.',
          );
        }

        return { allowed: false };
      }

      await this.settingsService.registerOwner(userId, chatId);
      return { allowed: true, userId, chatId, bootstrapOwner: true };
    }

    if (persistedOwnerId !== userId) {
      if (!silent) {
        await ctx.reply('Este bot esta restrito ao dono registrado.');
      }

      return { allowed: false };
    }

    await this.settingsService.rememberOwnerChat(chatId);
    return { allowed: true, userId, chatId, bootstrapOwner: false };
  }

  private getSingleArg(commandText: string, usage: string): string {
    const args = this.getCommandArgs(commandText);
    if (!args.length) {
      throw new BadRequestException(`Uso: ${usage}`);
    }

    return args[0];
  }

  private getCommandArgs(commandText: string): string[] {
    return commandText.trim().split(/\s+/).slice(1);
  }

  private parseDate(value: string, label: string): string {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException(
        `Formato invalido para ${label}. Use YYYY-MM-DD.`,
      );
    }

    const parsed = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException(`Data invalida para ${label}.`);
    }

    return value;
  }

  private assertDateOrder(outboundDate: string, returnDate: string): void {
    if (new Date(returnDate).getTime() < new Date(outboundDate).getTime()) {
      throw new BadRequestException('A data de volta nao pode ser antes da ida.');
    }
  }

  private parseOptionalPrice(value?: string): number | null {
    if (!value) {
      return null;
    }

    const normalized = value.includes(',')
      ? value.replace(/\./g, '').replace(',', '.')
      : value;
    const parsed = Number(normalized);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw new BadRequestException(
        'Preco maximo invalido. Exemplo valido: 1600 ou 1600,50.',
      );
    }

    return parsed;
  }

  private parseRouteId(value: string): number {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new BadRequestException('O id da rota precisa ser um numero inteiro.');
    }

    return parsed;
  }
}
