import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  /** Hurtigt tjek af at API'et kører: GET http://localhost:3000 */
  @Get()
  health() {
    return { name: 'Red Maden API', status: 'ok' };
  }
}
