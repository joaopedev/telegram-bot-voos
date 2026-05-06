import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FareSnapshot } from '../entities/fare-snapshot.entity';
import { TrackedRoute } from '../entities/tracked-route.entity';
import { FlightQuoteResult } from '../interfaces/flight-quote.interface';
import { FlightSearchService } from './flight-search.service';

export interface RouteCheckOutcome {
  route: TrackedRoute;
  quote: FlightQuoteResult;
  previousPrice: number | null;
  shouldNotify: boolean;
  notificationReason: string | null;
}

@Injectable()
export class TrackedRouteCheckerService {
  constructor(
    @InjectRepository(TrackedRoute)
    private readonly trackedRoutesRepository: Repository<TrackedRoute>,
    @InjectRepository(FareSnapshot)
    private readonly fareSnapshotsRepository: Repository<FareSnapshot>,
    private readonly flightSearchService: FlightSearchService,
  ) {}

  async checkRoute(route: TrackedRoute): Promise<RouteCheckOutcome> {
    const previousPrice = this.parseDecimal(route.lastQuotedPrice);
    const previousNotifiedPrice = this.parseDecimal(route.lastNotifiedPrice);
    const thresholdPrice = this.parseDecimal(route.maxPrice);

    const quote = await this.flightSearchService.quote({
      originIata: route.originIata,
      destinationIata: route.destinationIata,
      outboundDate: route.outboundDate,
      returnDate: route.returnDate,
      adults: route.adults,
      currencyCode: route.currencyCode,
      onlyNonStop: route.onlyNonStop,
    });

    route.lastCheckedAt = new Date();

    if (quote.available) {
      route.lastQuotedPrice = quote.price.toFixed(2);
      route.lastQuotedCurrency = quote.currencyCode;
      route.lastSummary = quote.itinerarySummary;
      route.lastError = null;
    } else {
      route.lastError = quote.reason;
    }

    await this.trackedRoutesRepository.save(route);
    await this.fareSnapshotsRepository.save(
      this.fareSnapshotsRepository.create({
        routeId: route.id,
        success: quote.available,
        price: quote.available ? quote.price.toFixed(2) : null,
        currencyCode: quote.available ? quote.currencyCode : null,
        offerCount: quote.available ? quote.offerCount : 0,
        itinerarySummary: quote.available ? quote.itinerarySummary : null,
        message: quote.available ? null : quote.reason,
      }),
    );

    let shouldNotify = false;
    let notificationReason: string | null = null;

    if (quote.available) {
      const priceDropped =
        previousPrice !== null && Number(quote.price) < Number(previousPrice);
      const reachedThreshold =
        thresholdPrice !== null && Number(quote.price) <= Number(thresholdPrice);
      const alreadyNotifiedThisPrice =
        previousNotifiedPrice !== null &&
        Number(previousNotifiedPrice) === Number(quote.price);

      shouldNotify = (priceDropped || reachedThreshold) && !alreadyNotifiedThisPrice;

      if (shouldNotify) {
        notificationReason = reachedThreshold
          ? 'A tarifa ficou igual ou abaixo do teto configurado.'
          : 'A tarifa caiu desde a ultima consulta.';
      }
    }

    return {
      route,
      quote,
      previousPrice,
      shouldNotify,
      notificationReason,
    };
  }

  private parseDecimal(value: string | null): number | null {
    if (value === null || value === undefined) {
      return null;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
}
