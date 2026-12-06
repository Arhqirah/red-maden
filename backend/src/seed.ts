/**
 * Fylder databasen med testdata: npm run seed
 * Logins (adgangskode: password123):
 *   bager@test.dk   – butiksejer (web)
 *   kunde@test.dk   – kunde (app)
 */
import 'reflect-metadata';
import * as bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { ENTITIES, Offer, Store, User } from './entities';

async function seed() {
  const db = new DataSource({
    type: 'better-sqlite3',
    database: 'red-maden.sqlite',
    entities: ENTITIES,
    synchronize: true,
    dropSchema: true, // starter forfra hver gang
  });
  await db.initialize();

  const passwordHash = await bcrypt.hash('password123', 10);
  const [owner] = await db.getRepository(User).save([
    { email: 'bager@test.dk', name: 'Bente Bager', role: 'STORE_OWNER', passwordHash },
    { email: 'kunde@test.dk', name: 'Karl Kunde', role: 'CUSTOMER', passwordHash },
  ]);

  const store = await db.getRepository(Store).save({
    name: 'Bentes Bageri',
    address: 'Hovedgaden 1, 3460 Birkerød',
    ownerId: owner.id,
  });

  // Afhentning kl. 17-19 i dag – eller i morgen, hvis klokken er over 19
  const day = new Date();
  if (day.getHours() >= 19) day.setDate(day.getDate() + 1);
  const today = (h: number) => {
    const d = new Date(day);
    d.setHours(h, 0, 0, 0);
    return d;
  };

  await db.getRepository(Offer).save([
    {
      storeId: store.id, title: 'Pose med dagens brød', description: 'Blandet brød og boller',
      originalPrice: 120, price: 40, quantity: 5, quantityLeft: 5, weightKg: 1.5,
      pickupStart: today(17), pickupEnd: today(19),
    },
    {
      storeId: store.id, title: 'Wienerbrød-boks', description: '4 stk. fra i dag',
      originalPrice: 80, price: 30, quantity: 3, quantityLeft: 3, weightKg: 0.4,
      pickupStart: today(17), pickupEnd: today(19),
    },
  ]);

  console.log('Seed færdig ✔  (bager@test.dk / kunde@test.dk – password123)');
  await db.destroy();
}
seed();
