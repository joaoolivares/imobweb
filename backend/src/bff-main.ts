import { NestFactory } from '@nestjs/core';
import { BffModule } from './modules/bff/bff.module';

export async function bootstrapBff() {
  const app = await NestFactory.create(BffModule);
  const corsOrigin = process.env.CORS_ORIGIN;
  app.enableCors({
    origin: corsOrigin ? corsOrigin.split(',') : process.env.NODE_ENV !== 'production',
  });
  const port = Number(process.env.BFF_PORT || process.env.PORT || 3002);
  await app.listen(port, '0.0.0.0');
  console.log(`BFF is running on: ${await app.getUrl()}`);
}

if (require.main === module) {
  void bootstrapBff();
}
