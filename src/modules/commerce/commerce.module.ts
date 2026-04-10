import { Module } from "@nestjs/common";
import { CommerceQueryService } from "./commerce-query.service";

@Module({
  providers: [CommerceQueryService],
  exports: [CommerceQueryService],
})
export class CommerceModule {}
