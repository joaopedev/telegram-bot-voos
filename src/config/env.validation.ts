export interface AppEnvironment {
  PORT: number;
  APP_TIMEZONE: string;
  POSTGRES_HOST: string;
  POSTGRES_PORT: number;
  POSTGRES_DATABASE: string;
  POSTGRES_USER: string;
  POSTGRES_PASSWORD: string;
  POSTGRES_SSL: boolean;
  TELEGRAM_BOT_TOKEN: string;
  TELEGRAM_ALLOWED_USER_ID: string;
  ALLOW_OWNER_BOOTSTRAP: boolean;
  DEFAULT_ORIGIN_IATA: string;
  DEFAULT_CURRENCY_CODE: string;
  FARE_CHECK_CRON: string;
  RUN_CHECK_ON_BOOT: boolean;
  AMADEUS_CLIENT_ID: string;
  AMADEUS_CLIENT_SECRET: string;
  AMADEUS_BASE_URL: string;
  AMADEUS_RESULTS_LIMIT: number;
}

export function validateEnv(
  config: Record<string, unknown>,
): AppEnvironment {
  return {
    PORT: parseInteger(config.PORT, 'PORT', 3000),
    APP_TIMEZONE: parseString(
      config.APP_TIMEZONE,
      'APP_TIMEZONE',
      'America/Sao_Paulo',
    ),
    POSTGRES_HOST: parseString(
      config.POSTGRES_HOST,
      'POSTGRES_HOST',
      'localhost',
    ),
    POSTGRES_PORT: parseInteger(config.POSTGRES_PORT, 'POSTGRES_PORT', 5432),
    POSTGRES_DATABASE: parseString(
      config.POSTGRES_DATABASE,
      'POSTGRES_DATABASE',
      'telegram_flights',
    ),
    POSTGRES_USER: parseString(config.POSTGRES_USER, 'POSTGRES_USER', 'postgres'),
    POSTGRES_PASSWORD: parseString(
      config.POSTGRES_PASSWORD,
      'POSTGRES_PASSWORD',
      'postgres',
    ),
    POSTGRES_SSL: parseBoolean(config.POSTGRES_SSL, false),
    TELEGRAM_BOT_TOKEN: parseRequiredString(
      config.TELEGRAM_BOT_TOKEN,
      'TELEGRAM_BOT_TOKEN',
    ),
    TELEGRAM_ALLOWED_USER_ID: parseOptionalString(config.TELEGRAM_ALLOWED_USER_ID),
    ALLOW_OWNER_BOOTSTRAP: parseBoolean(config.ALLOW_OWNER_BOOTSTRAP, true),
    DEFAULT_ORIGIN_IATA: parseIata(
      config.DEFAULT_ORIGIN_IATA,
      'DEFAULT_ORIGIN_IATA',
      'GRU',
    ),
    DEFAULT_CURRENCY_CODE: parseCurrency(
      config.DEFAULT_CURRENCY_CODE,
      'DEFAULT_CURRENCY_CODE',
      'BRL',
    ),
    FARE_CHECK_CRON: parseString(
      config.FARE_CHECK_CRON,
      'FARE_CHECK_CRON',
      '0 0 */6 * * *',
    ),
    RUN_CHECK_ON_BOOT: parseBoolean(config.RUN_CHECK_ON_BOOT, false),
    AMADEUS_CLIENT_ID: parseRequiredString(
      config.AMADEUS_CLIENT_ID,
      'AMADEUS_CLIENT_ID',
    ),
    AMADEUS_CLIENT_SECRET: parseRequiredString(
      config.AMADEUS_CLIENT_SECRET,
      'AMADEUS_CLIENT_SECRET',
    ),
    AMADEUS_BASE_URL: parseString(
      config.AMADEUS_BASE_URL,
      'AMADEUS_BASE_URL',
      'https://test.api.amadeus.com',
    ).replace(/\/+$/, ''),
    AMADEUS_RESULTS_LIMIT: parseInteger(
      config.AMADEUS_RESULTS_LIMIT,
      'AMADEUS_RESULTS_LIMIT',
      10,
    ),
  };
}

function parseRequiredString(value: unknown, key: string): string {
  const parsed = parseOptionalString(value);
  if (!parsed) {
    throw new Error(`Variavel obrigatoria ausente: ${key}`);
  }

  return parsed;
}

function parseString(value: unknown, key: string, fallback: string): string {
  const parsed = parseOptionalString(value);
  return parsed || fallback;
}

function parseOptionalString(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }

  return value.trim();
}

function parseInteger(
  value: unknown,
  key: string,
  fallback: number,
): number {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    throw new Error(`Variavel ${key} precisa ser um inteiro valido.`);
  }

  return parsed;
}

function parseBoolean(value: unknown, fallback: boolean): boolean {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  if (typeof value === 'boolean') {
    return value;
  }

  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'y', 'sim'].includes(normalized)) {
    return true;
  }

  if (['false', '0', 'no', 'n', 'nao'].includes(normalized)) {
    return false;
  }

  throw new Error(`Valor booleano invalido: ${value as string}`);
}

function parseIata(value: unknown, key: string, fallback: string): string {
  const parsed = parseString(value, key, fallback).toUpperCase();
  if (!/^[A-Z]{3}$/.test(parsed)) {
    throw new Error(`Variavel ${key} precisa ser um codigo IATA com 3 letras.`);
  }

  return parsed;
}

function parseCurrency(value: unknown, key: string, fallback: string): string {
  const parsed = parseString(value, key, fallback).toUpperCase();
  if (!/^[A-Z]{3}$/.test(parsed)) {
    throw new Error(`Variavel ${key} precisa ter 3 letras.`);
  }

  return parsed;
}
