import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth';
import { ENTITIES } from './entities';
import { EventsGateway } from './events.gateway';
import { OffersController } from './offers';
import { ReservationsController } from './reservations';
import { StoresController, StoresService } from './stores';

@Module({
  imports: [
    // SQLite gør det nemt at komme i gang (ingen database-server).
    // Skift til Postgres senere ved at ændre type + forbindelsesoplysninger.
    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database: 'red-maden.sqlite',
      entities: ENTITIES,
      synchronize: true, // opretter tabellerne automatisk – kun til udvikling
    }),
    TypeOrmModule.forFeature(ENTITIES),
    AuthModule,
  ],
  controllers: [AppController, StoresController, OffersController, ReservationsController],
  providers: [StoresService, EventsGateway],
})
export class AppModule {}
