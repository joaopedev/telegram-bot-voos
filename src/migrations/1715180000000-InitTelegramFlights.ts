import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitTelegramFlights1715180000000
  implements MigrationInterface
{
  name = 'InitTelegramFlights1715180000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "app_settings" (
        "key" character varying(100) NOT NULL,
        "value" text NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_app_settings_key" PRIMARY KEY ("key")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "tracked_routes" (
        "id" SERIAL NOT NULL,
        "originIata" character varying(3) NOT NULL,
        "destinationIata" character varying(3) NOT NULL,
        "destinationAlias" character varying(120),
        "outboundDate" date NOT NULL,
        "returnDate" date,
        "adults" integer NOT NULL DEFAULT 1,
        "currencyCode" character varying(3) NOT NULL DEFAULT 'BRL',
        "onlyNonStop" boolean NOT NULL DEFAULT false,
        "maxPrice" numeric(10,2),
        "enabled" boolean NOT NULL DEFAULT true,
        "telegramUserId" character varying(32) NOT NULL,
        "chatId" character varying(32) NOT NULL,
        "lastQuotedPrice" numeric(10,2),
        "lastQuotedCurrency" character varying(3),
        "lastSummary" text,
        "lastError" text,
        "lastNotifiedPrice" numeric(10,2),
        "lastCheckedAt" TIMESTAMPTZ,
        "lastNotifiedAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_tracked_routes_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "fare_snapshots" (
        "id" SERIAL NOT NULL,
        "routeId" integer NOT NULL,
        "success" boolean NOT NULL DEFAULT true,
        "price" numeric(10,2),
        "currencyCode" character varying(3),
        "offerCount" integer NOT NULL DEFAULT 0,
        "itinerarySummary" text,
        "message" text,
        "checkedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_fare_snapshots_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      ALTER TABLE "fare_snapshots"
      ADD CONSTRAINT "FK_fare_snapshots_routeId"
      FOREIGN KEY ("routeId") REFERENCES "tracked_routes"("id")
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "fare_snapshots" DROP CONSTRAINT "FK_fare_snapshots_routeId"
    `);
    await queryRunner.query(`DROP TABLE "fare_snapshots"`);
    await queryRunner.query(`DROP TABLE "tracked_routes"`);
    await queryRunner.query(`DROP TABLE "app_settings"`);
  }
}
