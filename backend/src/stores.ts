import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Injectable,
  NotFoundException,
  Post,
  UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsString } from 'class-validator';
import { Repository } from 'typeorm';
import { AuthGuard, CurrentUser, JwtUser, Roles } from './auth/auth.guard';
import { Store } from './entities';

class CreateStoreDto {
  @IsString() name: string;
  @IsString() address: string;
}

@Injectable()
export class StoresService {
  constructor(@InjectRepository(Store) private stores: Repository<Store>) {}

  /** Kaster en fejl hvis brugeren ikke ejer butikken */
  async assertOwner(storeId: number, userId: number) {
    const store = await this.stores.findOneBy({ id: storeId });
    if (!store) throw new NotFoundException('Butikken findes ikke');
    if (store.ownerId !== userId) throw new ForbiddenException('Ikke din butik');
    return store;
  }
}

@Controller('stores')
export class StoresController {
  constructor(@InjectRepository(Store) private stores: Repository<Store>) {}

  @Get()
  findAll() {
    return this.stores.find({ order: { name: 'ASC' } });
  }

  @Get('mine')
  @UseGuards(AuthGuard)
  @Roles('STORE_OWNER')
  mine(@CurrentUser() user: JwtUser) {
    return this.stores.findBy({ ownerId: user.id });
  }

  @Post()
  @UseGuards(AuthGuard)
  @Roles('STORE_OWNER')
  create(@Body() dto: CreateStoreDto, @CurrentUser() user: JwtUser) {
    return this.stores.save(this.stores.create({ ...dto, ownerId: user.id }));
  }
}
