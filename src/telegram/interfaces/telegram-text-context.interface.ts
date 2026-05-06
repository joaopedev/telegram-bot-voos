import { Context } from 'telegraf';

export type TelegramTextContext = Context & {
  chat?: { id: number | string };
  from?: { id: number };
  message: { text: string };
  reply(text: string): Promise<unknown>;
};
