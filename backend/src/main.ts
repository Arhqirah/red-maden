import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  const port = process.env.PORT ?? 3000;
  // 0.0.0.0 så telefonen på samme wifi kan nå API'et
  await app.listen(port, '0.0.0.0');
  console.log(`API kører på http://localhost:${port}`);
}
bootstrap();
