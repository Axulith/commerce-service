import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envSchema } from './config';
import { GrpcModule } from './grpc';
import { HealthModule } from './modules';
import { PrismaModule } from './prisma';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (config: Record<string, unknown>) => envSchema.parse(config),
    }),
    PrismaModule,
    HealthModule,
    GrpcModule,
  ],
})
export class AppModule {}
