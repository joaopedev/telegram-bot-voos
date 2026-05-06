export class CreateTrackedRouteDto {
  originIata!: string;
  destinationIata!: string;
  destinationAlias?: string | null;
  outboundDate!: string;
  returnDate?: string | null;
  adults = 1;
  currencyCode = 'BRL';
  onlyNonStop = false;
  maxPrice?: number | null;
  telegramUserId!: string;
  chatId!: string;
}
