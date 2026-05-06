import { config as loadEnv } from 'dotenv';
import { DataSource } from 'typeorm';
import { validateEnv } from '../config/env.validation';
import { FareSnapshot } from '../flights/entities/fare-snapshot.entity';
import { TrackedRoute } from '../flights/entities/tracked-route.entity';
import { InitTelegramFlights1715180000000 } from '../migrations/1715180000000-InitTelegramFlights';
import { AppSetting } from '../settings/entities/app-setting.entity';

loadEnv();

const env = validateEnv(process.env as Record<string, unknown>);

export const appDataSource = new DataSource({
  type: 'postgres',
  host: env.POSTGRES_HOST,
  port: env.POSTGRES_PORT,
  username: env.POSTGRES_USER,
  password: env.POSTGRES_PASSWORD,
  database: env.POSTGRES_DATABASE,
  ssl: env.POSTGRES_SSL ? { rejectUnauthorized: false } : false,
  synchronize: false,
  entities: [AppSetting, TrackedRoute, FareSnapshot],
  migrations: [InitTelegramFlights1715180000000],
});

export default appDataSource;
