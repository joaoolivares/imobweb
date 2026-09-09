import { NestFactory } from '@nestjs/core';
import { BffModule } from './modules/bff/bff.module';

async function bootstrap() {
  const app = await NestFactory.create(BffModule);
  const port = Number(process.env.BFF_PORT || 3001);
  await app.listen(port);
  console.log(`BFF is running on: ${await app.getUrl()}`);
}

bootstrap();
