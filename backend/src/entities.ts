import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type Role = 'CUSTOMER' | 'STORE_OWNER';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  email: string;

  @Column({ select: false })
  passwordHash: string;

  @Column()
  name: string;

  @Column({ type: 'varchar', default: 'CUSTOMER' })
  role: Role;

  @CreateDateColumn()
  createdAt: Date;
}

@Entity()
export class Store {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  address: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  owner: User;

  @Column()
  ownerId: number;

  @OneToMany(() => Offer, (offer) => offer.store)
  offers: Offer[];
}

export type OfferStatus = 'ACTIVE' | 'SOLD_OUT' | 'EXPIRED';

@Entity()
export class Offer {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column({ default: '' })
  description: string;

  @Column('real')
  originalPrice: number;

  @Column('real')
  price: number;

  @Column('int')
  quantity: number;

  @Column('int')
  quantityLeft: number;

  /** Vægt pr. stk. i kg – bruges til at beregne "kg mad reddet" */
  @Column('real')
  weightKg: number;

  @Column()
  pickupStart: Date;

  @Column()
  pickupEnd: Date;

  @Column({ type: 'varchar', default: 'ACTIVE' })
  status: OfferStatus;

  @ManyToOne(() => Store, (store) => store.offers, { onDelete: 'CASCADE' })
  store: Store;

  @Column()
  storeId: number;

  @CreateDateColumn()
  createdAt: Date;
}

export type ReservationStatus = 'RESERVED' | 'PICKED_UP' | 'CANCELLED';

@Entity()
export class Reservation {
  @PrimaryGeneratedColumn()
  id: number;

  @Column('int')
  quantity: number;

  /** 4-cifret kode som kunden viser i butikken */
  @Column()
  pickupCode: string;

  @Column({ type: 'varchar', default: 'RESERVED' })
  status: ReservationStatus;

  @ManyToOne(() => Offer, { onDelete: 'CASCADE' })
  offer: Offer;

  @Column()
  offerId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Column()
  userId: number;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ nullable: true })
  pickedUpAt: Date;
}

export const ENTITIES = [User, Store, Offer, Reservation];
