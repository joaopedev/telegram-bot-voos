import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { FareSnapshot } from './fare-snapshot.entity';

@Entity({ name: 'tracked_routes' })
export class TrackedRoute {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 3 })
  originIata!: string;

  @Column({ length: 3 })
  destinationIata!: string;

  @Column({ length: 120, nullable: true })
  destinationAlias!: string | null;

  @Column({ type: 'date' })
  outboundDate!: string;

  @Column({ type: 'date', nullable: true })
  returnDate!: string | null;

  @Column({ type: 'int', default: 1 })
  adults!: number;

  @Column({ length: 3, default: 'BRL' })
  currencyCode!: string;

  @Column({ type: 'boolean', default: false })
  onlyNonStop!: boolean;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  maxPrice!: string | null;

  @Column({ type: 'boolean', default: true })
  enabled!: boolean;

  @Column({ length: 32 })
  telegramUserId!: string;

  @Column({ length: 32 })
  chatId!: string;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  lastQuotedPrice!: string | null;

  @Column({ length: 3, nullable: true })
  lastQuotedCurrency!: string | null;

  @Column({ type: 'text', nullable: true })
  lastSummary!: string | null;

  @Column({ type: 'text', nullable: true })
  lastError!: string | null;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  lastNotifiedPrice!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastCheckedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastNotifiedAt!: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;

  @OneToMany(() => FareSnapshot, (snapshot) => snapshot.route)
  snapshots!: FareSnapshot[];
}
