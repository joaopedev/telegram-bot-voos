import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FareSnapshot } from './entities/fare-snapshot.entity';
import { TrackedRoute } from './entities/tracked-route.entity';
import { AirportAliasService } from './services/airport-alias.service';
import { AmadeusAuthService } from './services/amadeus-auth.service';
import { FlightMessageService } from './services/flight-message.service';
import { FlightSearchService } from './services/flight-search.service';
import { TrackedRouteCheckerService } from './services/tracked-route-checker.service';
import { TrackedRoutesService } from './services/tracked-routes.service';

@Module({
  imports: [TypeOrmModule.forFeature([TrackedRoute, FareSnapshot])],
  providers: [
    AirportAliasService,
    AmadeusAuthService,
    FlightMessageService,
    FlightSearchService,
    TrackedRouteCheckerService,
    TrackedRoutesService,
  ],
  exports: [
    AirportAliasService,
    FlightMessageService,
    FlightSearchService,
    TrackedRouteCheckerService,
    TrackedRoutesService,
  ],
})
export class FlightsModule {}
