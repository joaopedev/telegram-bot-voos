export interface FlightQuoteRequest {
  originIata: string;
  destinationIata: string;
  outboundDate: string;
  returnDate?: string | null;
  adults: number;
  currencyCode: string;
  onlyNonStop: boolean;
}

export interface AvailableFlightQuote {
  available: true;
  provider: 'AMADEUS';
  price: number;
  currencyCode: string;
  offerCount: number;
  itinerarySummary: string;
  carrierLabels: string[];
}

export interface UnavailableFlightQuote {
  available: false;
  provider: 'AMADEUS';
  reason: string;
}

export type FlightQuoteResult = AvailableFlightQuote | UnavailableFlightQuote;
