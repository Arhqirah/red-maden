import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsInt, IsString, Max, Min } from 'class-validator';
import { DataSource, Repository } from 'typeorm';
import { AuthGuard, CurrentUser, JwtUser, Roles } from './auth/auth.guard';
import { Offer, Reservation } from './entities';
import { EventsGateway } from './events.gateway';
import { StoresService } from './stores';

/**
 * kg CO2e pr. kg madspild der undgås.
 * Tallet er et bud – find en kilde I kan henvise til i rapporten (fx Concito eller WRAP).
 */
const CO2_PER_KG_FOOD = 2.5;

class ReserveDto {
  @IsInt() @Min(1) @Max(10) quantity: number;
}

class PickupDto {
  @IsString() code: string;
}

@Controller()
export class ReservationsController {
  constructor(
    @InjectRepository(Reservation) private reservations: Repository<Reservation>,
    private dataSource: DataSource,
    private stores: StoresService,
    private events: EventsGateway,
  ) {}

  /**
   * Reservér et tilbud.
   * Alt sker i én transaktion, og antallet trækkes fra med en betinget UPDATE
   * ("... WHERE quantityLeft >= :q"). Så kan to kunder ikke købe den sidste vare samtidig.
   */
  @Post('offers/:id/reservations')
  @UseGuards(AuthGuard)
  @Roles('CUSTOMER')
  async reserve(
    @Param('id', ParseIntPipe) offerId: number,
    @Body() dto: ReserveDto,
    @CurrentUser() user: JwtUser,
  ) {
    const reservation = await this.dataSource.transaction(async (db) => {
      const result = await db
        .createQueryBuilder()
        .update(Offer)
        .set({ quantityLeft: () => 'quantityLeft - :q' })
        .where('id = :id AND status = :status AND quantityLeft >= :q', {
          id: offerId,
          status: 'ACTIVE',
          q: dto.quantity,
        })
        .execute();

      if (!result.affected) {
        throw new BadRequestException('Der er desværre ikke nok tilbage');
      }

      const offer = await db.findOneByOrFail(Offer, { id: offerId });
      if (offer.quantityLeft === 0) {
        offer.status = 'SOLD_OUT';
        await db.save(offer);
      }

      const pickupCode = String(Math.floor(1000 + Math.random() * 9000));
      const saved = await db.save(
        db.create(Reservation, { offerId, userId: user.id, quantity: dto.quantity, pickupCode }),
      );
      return { saved, offer };
    });

    const full = await this.reservations.findOne({
      where: { id: reservation.saved.id },
      relations: { offer: { store: true }, user: true },
    });
    this.events.offerChanged('offer.updated', reservation.offer);
    this.events.reservationChanged('reservation.created', reservation.offer.storeId, full);
    return full;
  }

  @Get('reservations/me')
  @UseGuards(AuthGuard)
  mine(@CurrentUser() user: JwtUser) {
    return this.reservations.find({
      where: { userId: user.id },
      relations: { offer: { store: true } },
      order: { createdAt: 'DESC' },
    });
  }

  @Patch('reservations/:id/cancel')
  @UseGuards(AuthGuard)
  async cancel(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtUser) {
    const r = await this.reservations.findOne({ where: { id }, relations: { offer: true } });
    if (!r) throw new NotFoundException();
    if (r.userId !== user.id) throw new ForbiddenException();
    if (r.status !== 'RESERVED') throw new BadRequestException('Kan ikke annulleres');

    r.status = 'CANCELLED';
    r.offer.quantityLeft += r.quantity;
    if (r.offer.status === 'SOLD_OUT') r.offer.status = 'ACTIVE';
    await this.dataSource.transaction(async (db) => {
      await db.save(r.offer);
      await db.save(r);
    });

    this.events.offerChanged('offer.updated', r.offer);
    this.events.reservationChanged('reservation.updated', r.offer.storeId, r);
    return r;
  }

  /** Web-dashboardet: butikkens reservationer */
  @Get('stores/:id/reservations')
  @UseGuards(AuthGuard)
  @Roles('STORE_OWNER')
  async forStore(@Param('id', ParseIntPipe) storeId: number, @CurrentUser() user: JwtUser) {
    await this.stores.assertOwner(storeId, user.id);
    return this.reservations.find({
      where: { offer: { storeId } },
      relations: { offer: true, user: true },
      order: { createdAt: 'DESC' },
    });
  }

  /** Butikken bekræfter afhentning med kundens 4-cifrede kode */
  @Post('reservations/:id/pickup')
  @UseGuards(AuthGuard)
  @Roles('STORE_OWNER')
  async pickup(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: PickupDto,
    @CurrentUser() user: JwtUser,
  ) {
    const r = await this.reservations.findOne({ where: { id }, relations: { offer: true, user: true } });
    if (!r) throw new NotFoundException();
    await this.stores.assertOwner(r.offer.storeId, user.id);
    if (r.status !== 'RESERVED') throw new BadRequestException('Reservationen er ikke aktiv');
    if (r.pickupCode !== dto.code) throw new BadRequestException('Forkert kode');

    r.status = 'PICKED_UP';
    r.pickedUpAt = new Date();
    await this.reservations.save(r);
    this.events.reservationChanged('reservation.updated', r.offer.storeId, r);
    return r;
  }

  /** Impact: hvor meget mad (og CO2) har brugeren reddet? */
  @Get('stats/me')
  @UseGuards(AuthGuard)
  async stats(@CurrentUser() user: JwtUser) {
    const picked = await this.reservations.find({
      where: { userId: user.id, status: 'PICKED_UP' },
      relations: { offer: true },
    });
    const kgSaved = picked.reduce((sum, r) => sum + r.quantity * r.offer.weightKg, 0);
    const moneySaved = picked.reduce(
      (sum, r) => sum + r.quantity * (r.offer.originalPrice - r.offer.price),
      0,
    );
    return {
      pickups: picked.length,
      kgSaved: round(kgSaved),
      co2SavedKg: round(kgSaved * CO2_PER_KG_FOOD),
      moneySaved: round(moneySaved),
    };
  }
}

const round = (n: number) => Math.round(n * 10) / 10;
