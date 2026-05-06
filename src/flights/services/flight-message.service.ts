import { Injectable } from '@nestjs/common';
import { TrackedRoute } from '../entities/tracked-route.entity';
import { FlightQuoteResult } from '../interfaces/flight-quote.interface';

@Injectable()
export class FlightMessageService {
  formatHelp(defaultOriginIata: string): string {
    return [
      'Comandos disponiveis:',
      `/watch <destino> <data-ida> [preco-max]  | origem padrao: ${defaultOriginIata}`,
      '/watchround <destino> <data-ida> <data-volta> [preco-max]',
      '/watchfrom <origem> <destino> <data-ida> [preco-max]',
      '/watchroundfrom <origem> <destino> <data-ida> <data-volta> [preco-max]',
      '/quote <origem> <destino> <data-ida> [data-volta]',
      '/list',
      '/check <id|all>',
      '/pause <id>',
      '/resume <id>',
      '/remove <id>',
      '',
      'Exemplos:',
      '/watch manaus 2026-06-25 1600',
      '/watchround floripa 2026-07-10 2026-07-17 1200',
      '/watchfrom VCP MAO 2026-06-25 1600',
    ].join('\n');
  }

  formatRouteCreated(route: TrackedRoute, quote: FlightQuoteResult): string {
    const header = [`Rota monitorada com sucesso.`, this.formatRouteLine(route)];
    return [header.join('\n'), this.formatQuoteBlock(quote)].join('\n');
  }

  formatRouteCheck(
    route: TrackedRoute,
    quote: FlightQuoteResult,
    note?: string | null,
  ): string {
    const lines = [this.formatRouteLine(route), this.formatQuoteBlock(quote)];
    if (note) {
      lines.push(`Observacao: ${note}`);
    }

    return lines.join('\n');
  }

  formatScheduledAlert(
    route: TrackedRoute,
    quote: Extract<FlightQuoteResult, { available: true }>,
    note?: string | null,
  ): string {
    const lines = [
      'Alerta de tarifa',
      this.formatRouteLine(route),
      this.formatQuoteBlock(quote),
    ];

    if (note) {
      lines.push(`Motivo: ${note}`);
    }

    return lines.join('\n');
  }

  formatAdHocQuote(
    originIata: string,
    destinationIata: string,
    outboundDate: string,
    returnDate: string | null,
    quote: FlightQuoteResult,
  ): string {
    const routeLike = {
      id: 0,
      originIata,
      destinationIata,
      outboundDate,
      returnDate,
      maxPrice: null,
    } as TrackedRoute;

    return [
      'Consulta avulsa',
      this.formatRouteLine(routeLike, false),
      this.formatQuoteBlock(quote),
    ].join('\n');
  }

  formatRoutesList(routes: TrackedRoute[]): string {
    if (!routes.length) {
      return 'Voce ainda nao tem rotas monitoradas.';
    }

    return [
      'Rotas monitoradas:',
      ...routes.map((route) => this.formatRouteLine(route)),
    ].join('\n');
  }

  formatRouteLine(route: TrackedRoute, includeStatus = true): string {
    const parts = [
      `#${route.id}`,
      `${route.originIata} -> ${route.destinationIata}`,
      `ida ${route.outboundDate}`,
    ];

    if (route.returnDate) {
      parts.push(`volta ${route.returnDate}`);
    }

    if (route.maxPrice) {
      parts.push(`teto ${this.formatCurrency(Number(route.maxPrice), route.currencyCode)}`);
    }

    if (includeStatus) {
      parts.push(route.enabled ? 'ativo' : 'pausado');
    }

    return parts.join(' | ');
  }

  private formatQuoteBlock(quote: FlightQuoteResult): string {
    if (!quote.available) {
      return `Status: sem oferta\nDetalhe: ${quote.reason}`;
    }

    const lines = [
      `Melhor preco: ${this.formatCurrency(quote.price, quote.currencyCode)}`,
      `Ofertas avaliadas: ${quote.offerCount}`,
    ];

    if (quote.carrierLabels.length) {
      lines.push(`Companhias: ${quote.carrierLabels.join(', ')}`);
    }

    lines.push(`Trechos:\n${quote.itinerarySummary}`);
    return lines.join('\n');
  }

  private formatCurrency(value: number, currencyCode: string): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: currencyCode,
      maximumFractionDigits: 2,
    }).format(value);
  }
}
