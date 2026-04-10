import { Controller } from "@nestjs/common";
import { GrpcMethod } from "@nestjs/microservices";
import type { ConsumerContext } from "../modules/commerce/consumer-context";
import { CommerceQueryService } from "../modules/commerce/commerce-query.service";

interface PingRequest {
  message?: string;
}

interface PingResponse {
  message: string;
}

interface ListProductsRequest {
  page?: number;
  limit?: number;
  categoryId?: string;
  brandId?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: string;
  sortOrder?: string;
  consumerContext?: ConsumerContext;
}

interface GetByIdRequest {
  id: string;
  consumerContext?: ConsumerContext;
}

interface GetBySlugRequest {
  slug: string;
  consumerContext?: ConsumerContext;
}

interface SearchProductsRequest {
  query: string;
  page?: number;
  limit?: number;
  consumerContext?: ConsumerContext;
}

interface ConsumerScopedRequest {
  consumerContext?: ConsumerContext;
}

@Controller()
export class CommerceGrpcController {
  constructor(private readonly commerceQuery: CommerceQueryService) {}

  @GrpcMethod("CommerceService", "Ping")
  ping(payload: PingRequest): PingResponse {
    return { message: payload?.message ?? "pong" };
  }

  @GrpcMethod("CommerceService", "ListProducts")
  listProducts(payload: ListProductsRequest) {
    return this.commerceQuery.listProducts(
      {
        page: payload.page ?? 1,
        limit: payload.limit ?? 20,
        categoryId: payload.categoryId,
        brandId: payload.brandId,
        minPrice: payload.minPrice,
        maxPrice: payload.maxPrice,
        sortBy: payload.sortBy,
        sortOrder: payload.sortOrder,
      },
      payload.consumerContext,
    );
  }

  @GrpcMethod("CommerceService", "GetProductById")
  getProductById(payload: GetByIdRequest) {
    return this.commerceQuery.getProductById(
      payload.id,
      payload.consumerContext,
    );
  }

  @GrpcMethod("CommerceService", "GetProductBySlug")
  getProductBySlug(payload: GetBySlugRequest) {
    return this.commerceQuery.getProductBySlug(
      payload.slug,
      payload.consumerContext,
    );
  }

  @GrpcMethod("CommerceService", "SearchProducts")
  searchProducts(payload: SearchProductsRequest) {
    return this.commerceQuery.searchProducts(
      {
        query: payload.query,
        page: payload.page ?? 1,
        limit: payload.limit ?? 20,
      },
      payload.consumerContext,
    );
  }

  @GrpcMethod("CommerceService", "ListCategories")
  listCategories(payload: ConsumerScopedRequest) {
    return this.commerceQuery.listCategories(payload.consumerContext);
  }

  @GrpcMethod("CommerceService", "GetCategoryById")
  getCategoryById(payload: GetByIdRequest) {
    return this.commerceQuery.getCategoryById(
      payload.id,
      payload.consumerContext,
    );
  }

  @GrpcMethod("CommerceService", "GetCategoryBySlug")
  getCategoryBySlug(payload: GetBySlugRequest) {
    return this.commerceQuery.getCategoryBySlug(
      payload.slug,
      payload.consumerContext,
    );
  }

  @GrpcMethod("CommerceService", "ListBrands")
  listBrands(payload: ConsumerScopedRequest) {
    return this.commerceQuery.listBrands(payload.consumerContext);
  }

  @GrpcMethod("CommerceService", "GetBrandById")
  getBrandById(payload: GetByIdRequest) {
    return this.commerceQuery.getBrandById(payload.id, payload.consumerContext);
  }
}
