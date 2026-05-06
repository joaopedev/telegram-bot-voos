import { BadRequestException, Injectable } from '@nestjs/common';

interface AirportAlias {
  iata: string;
  label: string;
}

@Injectable()
export class AirportAliasService {
  private readonly aliases = new Map<string, AirportAlias>([
    ['manaus', { iata: 'MAO', label: 'Manaus-AM' }],
    ['mao', { iata: 'MAO', label: 'Manaus-AM' }],
    ['florianopolis', { iata: 'FLN', label: 'Florianopolis-SC' }],
    ['floripa', { iata: 'FLN', label: 'Florianopolis-SC' }],
    ['fln', { iata: 'FLN', label: 'Florianopolis-SC' }],
    ['gru', { iata: 'GRU', label: 'Sao Paulo/Guarulhos' }],
    ['cgh', { iata: 'CGH', label: 'Sao Paulo/Congonhas' }],
    ['vcp', { iata: 'VCP', label: 'Campinas/Viracopos' }],
    ['gig', { iata: 'GIG', label: 'Rio de Janeiro/Galeao' }],
    ['sdu', { iata: 'SDU', label: 'Rio de Janeiro/Santos Dumont' }],
    ['bsb', { iata: 'BSB', label: 'Brasilia' }],
    ['cnf', { iata: 'CNF', label: 'Belo Horizonte/Confins' }],
  ]);

  resolve(input: string): AirportAlias {
    const normalized = this.normalize(input);
    const knownAlias = this.aliases.get(normalized);
    if (knownAlias) {
      return knownAlias;
    }

    const uppercase = normalized.toUpperCase();
    if (/^[A-Z]{3}$/.test(uppercase)) {
      return {
        iata: uppercase,
        label: uppercase,
      };
    }

    throw new BadRequestException(
      `Nao consegui entender o aeroporto "${input}". Use um alias conhecido ou um codigo IATA.`,
    );
  }

  private normalize(input: string): string {
    return input
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }
}
