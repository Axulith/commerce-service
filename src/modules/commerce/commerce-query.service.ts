import { Injectable } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../../prisma";
import { parseConsumerContext, type ConsumerContext } from "./consumer-context";

interface ListProductsParams {
  page: number;
  limit: number;
  categoryId?: string;
  brandId?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: string;
  sortOrder?: string;
}

interface SearchProductsParams {
  query: string;
  page: number;
  limit: number;
}

const PRODUCT_DETAIL_INCLUDE = {
  category: true,
  brand: true,
  images: { orderBy: { displayOrder: "asc" as const } },
  reviews: { orderBy: { date: "desc" as const } },
  tags: true,
} satisfies Prisma.ProductInclude;

@Injectable()
export class CommerceQueryService {
  constructor(private readonly prisma: PrismaService) {}

  async listProducts(
    params: ListProductsParams,
    consumerContext?: ConsumerContext,
  ) {
    const {
      page,
      limit,
      categoryId,
      brandId,
      minPrice,
      maxPrice,
      sortBy,
      sortOrder,
    } = params;
    const skip = (page - 1) * limit;

    const where = this.buildTenantAwareProductWhere(consumerContext);
    if (categoryId) where.categoryId = categoryId;
    if (brandId) where.brandId = brandId;
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) where.price.gte = minPrice;
      if (maxPrice !== undefined) where.price.lte = maxPrice;
    }

    const orderBy = this.buildOrderBy(sortBy, sortOrder);

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: { category: true, brand: true },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      products: products.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        description: p.description,
        price: p.price.toString(),
        discountPercentage: p.discountPercentage,
        rating: p.rating,
        stock: p.stock,
        availabilityStatus: p.availabilityStatus,
        thumbnail: p.thumbnail,
        categoryName: p.category.name,
        brandName: p.brand?.name ?? "",
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getProductById(id: string, consumerContext?: ConsumerContext) {
    this.requireConsumerContext(consumerContext);

    const product = await this.prisma.product.findUnique({
      where: { id },
      include: PRODUCT_DETAIL_INCLUDE,
    });

    if (!product) return { found: false, product: undefined };
    return { found: true, product: this.toProductView(product) };
  }

  async getProductBySlug(slug: string, consumerContext?: ConsumerContext) {
    this.requireConsumerContext(consumerContext);

    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: PRODUCT_DETAIL_INCLUDE,
    });

    if (!product) return { found: false, product: undefined };
    return { found: true, product: this.toProductView(product) };
  }

  async searchProducts(
    params: SearchProductsParams,
    consumerContext?: ConsumerContext,
  ) {
    const { query, page, limit } = params;
    const skip = (page - 1) * limit;
    this.requireConsumerContext(consumerContext);

    const where: Prisma.ProductWhereInput = {
      OR: [
        { title: { contains: query, mode: "insensitive" } },
        { description: { contains: query, mode: "insensitive" } },
        { sku: { contains: query, mode: "insensitive" } },
        { tags: { some: { name: { contains: query, mode: "insensitive" } } } },
      ],
    };

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { rating: "desc" },
        include: { category: true, brand: true },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      products: products.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        description: p.description,
        price: p.price.toString(),
        discountPercentage: p.discountPercentage,
        rating: p.rating,
        stock: p.stock,
        availabilityStatus: p.availabilityStatus,
        thumbnail: p.thumbnail,
        categoryName: p.category.name,
        brandName: p.brand?.name ?? "",
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async listCategories(consumerContext?: ConsumerContext) {
    this.requireConsumerContext(consumerContext);

    const categories = await this.prisma.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true } } },
    });

    return {
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        productCount: c._count.products,
      })),
    };
  }

  async getCategoryById(id: string, consumerContext?: ConsumerContext) {
    this.requireConsumerContext(consumerContext);

    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });

    if (!category) return { found: false, category: undefined };
    return {
      found: true,
      category: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        productCount: category._count.products,
      },
    };
  }

  async getCategoryBySlug(slug: string, consumerContext?: ConsumerContext) {
    this.requireConsumerContext(consumerContext);

    const category = await this.prisma.category.findUnique({
      where: { slug },
      include: { _count: { select: { products: true } } },
    });

    if (!category) return { found: false, category: undefined };
    return {
      found: true,
      category: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        productCount: category._count.products,
      },
    };
  }

  async listBrands(consumerContext?: ConsumerContext) {
    this.requireConsumerContext(consumerContext);

    const brands = await this.prisma.brand.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true } } },
    });

    return {
      brands: brands.map((b) => ({
        id: b.id,
        name: b.name,
        productCount: b._count.products,
      })),
    };
  }

  async getBrandById(id: string, consumerContext?: ConsumerContext) {
    this.requireConsumerContext(consumerContext);

    const brand = await this.prisma.brand.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });

    if (!brand) return { found: false, brand: undefined };
    return {
      found: true,
      brand: {
        id: brand.id,
        name: brand.name,
        productCount: brand._count.products,
      },
    };
  }

  private toProductView(
    product: Awaited<ReturnType<typeof this.findProductWithRelations>>,
  ) {
    return {
      id: product.id,
      title: product.title,
      slug: product.slug,
      description: product.description,
      sku: product.sku,
      price: product.price.toString(),
      discountPercentage: product.discountPercentage,
      rating: product.rating,
      stock: product.stock,
      weight: product.weight,
      width: product.width,
      height: product.height,
      depth: product.depth,
      warrantyInformation: product.warrantyInformation ?? "",
      shippingInformation: product.shippingInformation ?? "",
      returnPolicy: product.returnPolicy ?? "",
      minimumOrderQuantity: product.minimumOrderQuantity,
      availabilityStatus: product.availabilityStatus,
      barcode: product.barcode ?? "",
      thumbnail: product.thumbnail,
      category: {
        id: product.category.id,
        name: product.category.name,
        slug: product.category.slug,
        productCount: 0,
      },
      brand: product.brand
        ? { id: product.brand.id, name: product.brand.name, productCount: 0 }
        : undefined,
      images: product.images.map((img) => ({
        id: img.id,
        url: img.url,
        displayOrder: img.displayOrder,
      })),
      reviews: product.reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        reviewerName: r.reviewerName,
        reviewerEmail: r.reviewerEmail,
        date: r.date.toISOString(),
      })),
      tags: product.tags.map((t) => t.name),
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
    };
  }

  private buildOrderBy(
    sortBy?: string,
    sortOrder?: string,
  ): Prisma.ProductOrderByWithRelationInput {
    const direction = sortOrder === "asc" ? "asc" : "desc";
    switch (sortBy) {
      case "price":
        return { price: direction };
      case "rating":
        return { rating: direction };
      case "title":
        return { title: direction };
      case "created_at":
        return { createdAt: direction };
      default:
        return { createdAt: "desc" };
    }
  }

  private findProductWithRelations() {
    return this.prisma.product.findFirstOrThrow({
      include: PRODUCT_DETAIL_INCLUDE,
    });
  }

  private requireConsumerContext(
    consumerContext?: ConsumerContext,
  ): ConsumerContext {
    return parseConsumerContext(consumerContext);
  }

  private buildTenantAwareProductWhere(
    consumerContext?: ConsumerContext,
  ): Prisma.ProductWhereInput {
    this.requireConsumerContext(consumerContext);

    // The current catalog schema is still single-tenant.
    // Keep consumer context mandatory so tenant scoping plugs in here
    // as soon as product, category, and brand ownership fields exist.
    return {};
  }
}
