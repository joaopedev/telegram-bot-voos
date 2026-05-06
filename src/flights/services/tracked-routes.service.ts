import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateTrackedRouteDto } from '../dto/create-tracked-route.dto';
import { TrackedRoute } from '../entities/tracked-route.entity';

@Injectable()
export class TrackedRoutesService {
  constructor(
    @InjectRepository(TrackedRoute)
    private readonly trackedRoutesRepository: Repository<TrackedRoute>,
  ) {}

  async create(dto: CreateTrackedRouteDto): Promise<TrackedRoute> {
    const route = this.trackedRoutesRepository.create({
      originIata: dto.originIata,
      destinationIata: dto.destinationIata,
      destinationAlias: dto.destinationAlias ?? null,
      outboundDate: dto.outboundDate,
      returnDate: dto.returnDate ?? null,
      adults: dto.adults,
      currencyCode: dto.currencyCode,
      onlyNonStop: dto.onlyNonStop,
      maxPrice:
        dto.maxPrice === undefined || dto.maxPrice === null
          ? null
          : dto.maxPrice.toFixed(2),
      enabled: true,
      telegramUserId: dto.telegramUserId,
      chatId: dto.chatId,
    });

    return this.trackedRoutesRepository.save(route);
  }

  async findByUser(telegramUserId: string): Promise<TrackedRoute[]> {
    return this.trackedRoutesRepository.find({
      where: { telegramUserId },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findEnabled(): Promise<TrackedRoute[]> {
    return this.trackedRoutesRepository.find({
      where: { enabled: true },
      order: {
        createdAt: 'ASC',
      },
    });
  }

  async findOneForUser(
    id: number,
    telegramUserId: string,
  ): Promise<TrackedRoute> {
    const route = await this.trackedRoutesRepository.findOne({
      where: { id, telegramUserId },
    });

    if (!route) {
      throw new NotFoundException(`Nao encontrei a rota #${id}.`);
    }

    return route;
  }

  async setEnabled(
    id: number,
    telegramUserId: string,
    enabled: boolean,
  ): Promise<TrackedRoute> {
    const route = await this.findOneForUser(id, telegramUserId);
    route.enabled = enabled;
    return this.trackedRoutesRepository.save(route);
  }

  async remove(id: number, telegramUserId: string): Promise<void> {
    const route = await this.findOneForUser(id, telegramUserId);
    await this.trackedRoutesRepository.remove(route);
  }

  async markNotified(routeId: number, price: number): Promise<void> {
    await this.trackedRoutesRepository.update(routeId, {
      lastNotifiedAt: new Date(),
      lastNotifiedPrice: price.toFixed(2),
    });
  }

  async save(route: TrackedRoute): Promise<TrackedRoute> {
    return this.trackedRoutesRepository.save(route);
  }

  async countEnabled(): Promise<number> {
    return this.trackedRoutesRepository.count({
      where: { enabled: true },
    });
  }
}
