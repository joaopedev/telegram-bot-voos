import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppSetting } from './entities/app-setting.entity';

const OWNER_USER_ID_KEY = 'telegram.owner.userId';
const OWNER_CHAT_ID_KEY = 'telegram.owner.chatId';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(AppSetting)
    private readonly settingsRepository: Repository<AppSetting>,
  ) {}

  async get(key: string): Promise<string | null> {
    const setting = await this.settingsRepository.findOne({ where: { key } });
    return setting?.value ?? null;
  }

  async set(key: string, value: string): Promise<void> {
    await this.settingsRepository.save({ key, value });
  }

  async getOwnerUserId(): Promise<string | null> {
    return this.get(OWNER_USER_ID_KEY);
  }

  async getOwnerChatId(): Promise<string | null> {
    return this.get(OWNER_CHAT_ID_KEY);
  }

  async registerOwner(userId: string, chatId: string): Promise<void> {
    await Promise.all([
      this.set(OWNER_USER_ID_KEY, userId),
      this.set(OWNER_CHAT_ID_KEY, chatId),
    ]);
  }

  async rememberOwnerChat(chatId: string): Promise<void> {
    await this.set(OWNER_CHAT_ID_KEY, chatId);
  }
}
