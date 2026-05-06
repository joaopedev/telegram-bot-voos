import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class AmadeusAuthService {
  private readonly logger = new Logger(AmadeusAuthService.name);
  private cachedToken: string | null = null;
  private expiresAt = 0;

  constructor(private readonly configService: ConfigService) {}

  async getAccessToken(): Promise<string> {
    if (this.cachedToken && Date.now() < this.expiresAt - 30_000) {
      return this.cachedToken;
    }

    const params = new URLSearchParams();
    params.set('grant_type', 'client_credentials');
    params.set(
      'client_id',
      this.configService.get<string>('AMADEUS_CLIENT_ID') as string,
    );
    params.set(
      'client_secret',
      this.configService.get<string>('AMADEUS_CLIENT_SECRET') as string,
    );

    const baseUrl = this.configService.get<string>('AMADEUS_BASE_URL') as string;
    const response = await axios.post(
      `${baseUrl}/v1/security/oauth2/token`,
      params.toString(),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      },
    );

    this.cachedToken = response.data.access_token as string;
    this.expiresAt = Date.now() + Number(response.data.expires_in ?? 0) * 1000;
    this.logger.log('Token da Amadeus renovado.');

    return this.cachedToken;
  }
}
