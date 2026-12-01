import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { join } from 'node:path';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { parseWebOrigin } from './common/tenant-origin';
import { PrismaService } from './database/prisma.service';
import { bootstrapBff } from './bff-main';

async function bootstrap() {
  if (process.env.APP_MODE === 'bff') {
    await bootstrapBff();
    return;
  }

  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  if (
    !configService.get<string>('SUPABASE_STORAGE_BUCKET') &&
    configService.get<string>('NODE_ENV') !== 'production'
  ) {
    app.useStaticAssets(join(process.cwd(), 'uploads', 'mock-s3'), { prefix: '/uploads/mock-s3/' });
  }

  app.use(helmet());
  app.enableShutdownHooks();
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    })
  );

  const allowedOrigins = (configService.get<string>('CORS_ORIGIN') || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
  const prisma = app.get(PrismaService);
  const logger = new Logger('CorsOrigin');
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      const parsed = parseWebOrigin(origin);
      if (!parsed || (process.env.NODE_ENV === 'production' && parsed.protocol !== 'https:')) {
        callback(null, false);
        return;
      }
      if (
        process.env.NODE_ENV !== 'production' &&
        ['localhost', '127.0.0.1', '::1', '[::1]'].includes(parsed.hostname)
      ) {
        callback(null, true);
        return;
      }

      void prisma.tenantSettings
        .findFirst({
          where: {
            customDomain: {
              equals: parsed.hostname,
              mode: 'insensitive',
            },
          },
          select: { id: true },
        })
        .then(settings => callback(null, Boolean(settings)))
        .catch(error => {
          logger.error(`Could not validate CORS origin ${origin}: ${String(error)}`);
          callback(error, false);
        });
    },
  });

  const config = new DocumentBuilder()
    .setTitle('RevendaWebCar API')
    .setDescription('API da plataforma RevendaWebCar para gestão de revendas e veículos')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port, '0.0.0.0');
  console.log(`Application is running on: ${await app.getUrl()}`);
}

void bootstrap();
