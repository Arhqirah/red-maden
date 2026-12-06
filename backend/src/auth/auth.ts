import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { IsEmail, IsIn, IsString, MinLength } from 'class-validator';
import { Repository } from 'typeorm';
import { Role, User } from '../entities';
import { AuthGuard, CurrentUser, JwtUser } from './auth.guard';

class RegisterDto {
  @IsEmail() email: string;
  @IsString() @MinLength(6) password: string;
  @IsString() name: string;
  @IsIn(['CUSTOMER', 'STORE_OWNER']) role: Role;
}

class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    private jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    if (await this.users.findOneBy({ email: dto.email })) {
      throw new ConflictException('E-mailen er allerede i brug');
    }
    const user = await this.users.save(
      this.users.create({
        email: dto.email,
        name: dto.name,
        role: dto.role,
        passwordHash: await bcrypt.hash(dto.password, 10),
      }),
    );
    return this.tokenFor(user);
  }

  async login(dto: LoginDto) {
    const user = await this.users.findOne({
      where: { email: dto.email },
      select: { id: true, email: true, name: true, role: true, passwordHash: true },
    });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Forkert e-mail eller adgangskode');
    }
    return this.tokenFor(user);
  }

  private tokenFor(user: User) {
    const payload: JwtUser = { id: user.id, email: user.email, role: user.role };
    return {
      accessToken: this.jwt.sign(payload),
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    };
  }
}

@Controller()
export class AuthController {
  constructor(
    private auth: AuthService,
    @InjectRepository(User) private users: Repository<User>,
  ) {}

  @Post('auth/register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('auth/login')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('auth/me')
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: JwtUser) {
    return this.users.findOneBy({ id: user.id });
  }

  /** GDPR: brugeren kan selv slette sin konto og alle sine data */
  @Delete('users/me')
  @UseGuards(AuthGuard)
  async deleteMe(@CurrentUser() user: JwtUser) {
    await this.users.delete(user.id);
    return { deleted: true };
  }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET ?? 'dev-secret-skift-mig',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
