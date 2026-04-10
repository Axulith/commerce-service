import { Module } from '@nestjs/common';
import { CommerceModule } from '../modules/commerce';
import { CommerceGrpcController } from './commerce.grpc.controller';

@Module({
  imports: [CommerceModule],
  controllers: [CommerceGrpcController],
})
export class GrpcModule {}
