import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import { IsDate, IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { MoreThan, Repository } from 'typeorm';
import { AuthGuard, CurrentUser, JwtUser, Roles } from './auth/auth.guard';
import { Offer } from './entities';
import { EventsGateway } from './events.gateway';
import { StoresService } from './stores';

class CreateOfferDto {
  @IsInt() storeId: number;
  @IsString() title: string;
  @IsOptional() @IsString() description?: string;
  @IsNumber() @Min(0) originalPrice: number;
  @IsNumber() @Min(0) price: number;
  @IsInt() @Min(1) quantity: number;
  @IsNumber() @Min(0) weightKg: number;
  @Type(() => Date) @IsDate() pickupStart: Date;
  @Type(() => Date) @IsDate() pickupEnd: Date;
}

class UpdateOfferDto {
  @IsOptional() @IsNumber() @Min(0) price?: number;
  @IsOptional() @IsInt() @Min(0) quantityLeft?: number;
}

@Controller()
export class OffersController {
  constructor(
    @InjectRepository(Offer) private offers: Repository<Offer>,
    private stores: StoresService,
    private events: EventsGateway,
  ) {}

  /** Appen: alle aktive tilbud der stadig kan hentes */
  @Get('offers')
  findActive() {
    return this.offers.find({
      where: { status: 'ACTIVE', quantityLeft: MoreThan(0), pickupEnd: MoreThan(new Date()) },
      relations: { store: true },
      order: { pickupEnd: 'ASC' },
    });
  }

  @Get('stores/:id/offers')
  findForStore(@Param('id', ParseIntPipe) storeId: number) {
    return this.offers.find({ where: { storeId }, order: { createdAt: 'DESC' } });
  }

  @Post('offers')
  @UseGuards(AuthGuard)
  @Roles('STORE_OWNER')
  async create(@Body() dto: CreateOfferDto, @CurrentUser() user: JwtUser) {
    await this.stores.assertOwner(dto.storeId, user.id);
    const saved = await this.offers.save(
      this.offers.create({ ...dto, quantityLeft: dto.quantity }),
    );
    const offer = await this.offers.findOne({ where: { id: saved.id }, relations: { store: true } });
    this.events.offerChanged('offer.created', offer);
    return offer;
  }

  @Patch('offers/:id')
  @UseGuards(AuthGuard)
  @Roles('STORE_OWNER')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOfferDto,
    @CurrentUser() user: JwtUser,
  ) {
    const offer = await this.findOwned(id, user.id);
    Object.assign(offer, dto);
    offer.status = offer.quantityLeft > 0 ? 'ACTIVE' : 'SOLD_OUT';
    const saved = await this.offers.save(offer);
    this.events.offerChanged('offer.updated', saved);
    return saved;
  }

  @Delete('offers/:id')
  @UseGuards(AuthGuard)
  @Roles('STORE_OWNER')
  async remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtUser) {
    const offer = await this.findOwned(id, user.id);
    offer.status = 'EXPIRED';
    const saved = await this.offers.save(offer);
    this.events.offerChanged('offer.updated', saved);
    return saved;
  }

  private async findOwned(id: number, userId: number) {
    const offer = await this.offers.findOneBy({ id });
    if (!offer) throw new NotFoundException('Tilbuddet findes ikke');
    await this.stores.assertOwner(offer.storeId, userId);
    return offer;
  }
}
