import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import {
  FlightQuoteRequest,
  FlightQuoteResult,
} from '../interfaces/flight-quote.interface';
import { AmadeusAuthService } from './amadeus-auth.service';

interface AmadeusCarrierDictionary {
  [code: string]: string;
}

@Injectable()
export class FlightSearchService {
  constructor(
    private readonly configService: ConfigService,
    private readonly amadeusAuthService: AmadeusAuthService,
  ) {}

  async quote(request: FlightQuoteRequest): Promise<FlightQuoteResult> {
    const token = await this.amadeusAuthService.getAccessToken();
    const baseUrl = this.configService.get<string>('AMADEUS_BASE_URL') as string;
    const maxResults =
      this.configService.get<number>('AMADEUS_RESULTS_LIMIT') ?? 10;

    try {
      const response = await axios.get(`${baseUrl}/v2/shopping/flight-offers`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          originLocationCode: request.originIata,
          destinationLocationCode: request.destinationIata,
          departureDate: request.outboundDate,
          returnDate: request.returnDate ?? undefined,
          adults: request.adults,
          currencyCode: request.currencyCode,
          nonStop: request.onlyNonStop || undefined,
          max: maxResults,
        },
      });

      const offers = Array.isArray(response.data?.data) ? response.data.data : [];
      if (!offers.length) {
        return {
          available: false,
          provider: 'AMADEUS',
          reason: 'Nenhuma oferta encontrada para os filtros informados.',
        };
      }

      const bestOffer = [...offers].sort(
        (left, right) =>
          Number(left.price?.grandTotal ?? Number.MAX_SAFE_INTEGER) -
          Number(right.price?.grandTotal ?? Number.MAX_SAFE_INTEGER),
      )[0];

      const dictionaries = (response.data?.dictionaries?.carriers ??
        {}) as AmadeusCarrierDictionary;
      const carrierLabels = this.extractCarrierLabels(bestOffer, dictionaries);

      return {
        available: true,
        provider: 'AMADEUS',
        price: Number(bestOffer.price.grandTotal),
        currencyCode: bestOffer.price.currency ?? request.currencyCode,
        offerCount: offers.length,
        itinerarySummary: this.buildItinerarySummary(bestOffer),
        carrierLabels,
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const apiError =
          (error.response?.data?.errors as Array<Record<string, string>> | undefined)
            ?.map((item) => item.detail || item.title)
            .filter(Boolean)
            .join(' | ') || error.message;

        return {
          available: false,
          provider: 'AMADEUS',
          reason: `Falha ao consultar a Amadeus: ${apiError}`,
        };
      }

      return {
        available: false,
        provider: 'AMADEUS',
        reason: 'Falha inesperada ao consultar a Amadeus.',
      };
    }
  }

  private buildItinerarySummary(bestOffer: Record<string, any>): string {
    const itineraries = Array.isArray(bestOffer.itineraries)
      ? bestOffer.itineraries
      : [];

    return itineraries
      .map((itinerary: Record<string, any>, index: number) => {
        const segments = Array.isArray(itinerary.segments) ? itinerary.segments : [];
        if (!segments.length) {
          return index === 0 ? 'Ida: sem detalhes.' : 'Volta: sem detalhes.';
        }

        const firstSegment = segments[0];
        const lastSegment = segments[segments.length - 1];
        const stops = Math.max(segments.length - 1, 0);
        const label = index === 0 ? 'Ida' : 'Volta';

        return [
          `${label}: ${firstSegment.departure.iataCode} ${this.formatDateTime(
            firstSegment.departure.at,
          )} -> ${lastSegment.arrival.iataCode} ${this.formatDateTime(
            lastSegment.arrival.at,
          )}`,
          `paradas: ${stops}`,
        ].join(' | ');
      })
      .join('\n');
  }

  private extractCarrierLabels(
    bestOffer: Record<string, any>,
    dictionaries: AmadeusCarrierDictionary,
  ): string[] {
    const codes = new Set<string>();
    const itineraries = Array.isArray(bestOffer.itineraries)
      ? bestOffer.itineraries
      : [];

    itineraries.forEach((itinerary: Record<string, any>) => {
      const segments = Array.isArray(itinerary.segments) ? itinerary.segments : [];
      segments.forEach((segment: Record<string, any>) => {
        if (segment.carrierCode) {
          codes.add(segment.carrierCode as string);
        }
      });
    });

    return [...codes].map((code) => dictionaries[code] || code);
  }

  private formatDateTime(value: string): string {
    return value ? value.replace('T', ' ').slice(0, 16) : 'n/d';
  }
}
