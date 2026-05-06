import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { TrackedRoute } from './tracked-route.entity';

@Entity({ name: 'fare_snapshots' })
export class FareSnapshot {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  routeId!: number;

  @ManyToOne(() => TrackedRoute, (route) => route.snapshots, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'routeId' })
  route!: TrackedRoute;

  @Column({ type: 'boolean', default: true })
  success!: boolean;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  price!: string | null;

  @Column({ length: 3, nullable: true })
  currencyCode!: string | null;

  @Column({ type: 'int', default: 0 })
  offerCount!: number;

  @Column({ type: 'text', nullable: true })
  itinerarySummary!: string | null;

  @Column({ type: 'text', nullable: true })
  message!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  checkedAt!: Date;
}
