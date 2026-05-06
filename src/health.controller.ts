import { Controller, Get } from '@nestjs/common';
import { TrackedRoutesService } from './flights/services/tracked-routes.service';

@Controller()
export class HealthController {
  constructor(
    private readonly trackedRoutesService: TrackedRoutesService,
  ) {}

  @Get('health')
  async check(): Promise<Record<string, unknown>> {
    return {
      status: 'ok',
      activeRoutes: await this.trackedRoutesService.countEnabled(),
      timestamp: new Date().toISOString(),
    };
  }
}
