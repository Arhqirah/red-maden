import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Role } from '../entities';

export interface JwtUser {
  id: number;
  email: string;
  role: Role;
}

/** @Roles('STORE_OWNER') – kun brugere med denne rolle må kalde endpointet */
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);

/** @CurrentUser() – giver den indloggede bruger fra JWT-tokenet */
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): JwtUser =>
    ctx.switchToHttp().getRequest().user,
);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private jwt: JwtService,
    private reflector: Reflector,
  ) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const [type, token] = (req.headers.authorization ?? '').split(' ');
    if (type !== 'Bearer' || !token) throw new UnauthorizedException();

    try {
      req.user = this.jwt.verify<JwtUser>(token);
    } catch {
      throw new UnauthorizedException('Ugyldigt eller udløbet token');
    }

    const roles = this.reflector.get<Role[] | undefined>('roles', ctx.getHandler());
    if (roles && !roles.includes(req.user.role)) {
      throw new ForbiddenException('Du har ikke adgang til dette');
    }
    return true;
  }
}
