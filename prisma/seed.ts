import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DUMMYJSON_BASE = 'https://dummyjson.com';

interface DummyProduct {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  tags: string[];
  brand?: string;
  sku: string;
  weight: number;
  dimensions: { width: number; height: number; depth: number };
  warrantyInformation: string;
  shippingInformation: string;
  availabilityStatus: string;
  reviews: {
    rating: number;
    comment: string;
    date: string;
    reviewerName: string;
    reviewerEmail: string;
  }[];
  returnPolicy: string;
  minimumOrderQuantity: number;
  meta: {
    createdAt: string;
    updatedAt: string;
    barcode: string;
    qrCode: string;
  };
  thumbnail: string;
  images: string[];
}

interface DummyCategory {
  slug: string;
  name: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function fetchAllProducts(): Promise<DummyProduct[]> {
  const products: DummyProduct[] = [];
  let skip = 0;
  const limit = 30;

  while (true) {
    const res = await fetch(
      `${DUMMYJSON_BASE}/products?limit=${limit}&skip=${skip}`,
    );
    const data = (await res.json()) as {
      products: DummyProduct[];
      total: number;
    };
    products.push(...data.products);
    skip += limit;
    if (skip >= data.total) break;
  }

  return products;
}

async function fetchCategories(): Promise<DummyCategory[]> {
  const res = await fetch(`${DUMMYJSON_BASE}/products/categories`);
  return (await res.json()) as DummyCategory[];
}

async function main() {
  console.log('Fetching categories from DummyJSON...');
  const dummyCategories = await fetchCategories();

  console.log('Fetching all products from DummyJSON...');
  const dummyProducts = await fetchAllProducts();
  console.log(
    `Fetched ${dummyProducts.length} products in ${dummyCategories.length} categories`,
  );

  console.log('Clearing existing data...');
  await prisma.productReview.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.productTag.deleteMany();

  console.log('Seeding categories...');
  const categoryMap = new Map<string, string>();
  for (const cat of dummyCategories) {
    const created = await prisma.category.create({
      data: { name: cat.name, slug: cat.slug },
    });
    categoryMap.set(cat.slug, created.id);
  }

  console.log('Seeding brands...');
  const brandNames = new Set<string>();
  for (const p of dummyProducts) {
    if (p.brand) brandNames.add(p.brand);
  }

  const brandMap = new Map<string, string>();
  for (const name of brandNames) {
    const created = await prisma.brand.create({ data: { name } });
    brandMap.set(name, created.id);
  }

  console.log('Seeding tags...');
  const tagNames = new Set<string>();
  for (const p of dummyProducts) {
    for (const t of p.tags) tagNames.add(t);
  }

  const tagMap = new Map<string, string>();
  for (const name of tagNames) {
    const created = await prisma.productTag.create({ data: { name } });
    tagMap.set(name, created.id);
  }

  console.log('Seeding products...');
  const skuTracker = new Set<string>();

  for (const p of dummyProducts) {
    const categoryId = categoryMap.get(p.category);
    if (!categoryId) {
      console.warn(
        `Category "${p.category}" not found, skipping product "${p.title}"`,
      );
      continue;
    }

    let sku = p.sku;
    if (skuTracker.has(sku)) {
      sku = `${sku}-${p.id}`;
    }
    skuTracker.add(sku);

    const slug = `${slugify(p.title)}-${p.id}`;
    const brandId = p.brand ? (brandMap.get(p.brand) ?? null) : null;

    const product = await prisma.product.create({
      data: {
        title: p.title,
        slug,
        description: p.description,
        sku,
        price: p.price,
        discountPercentage: p.discountPercentage,
        rating: p.rating,
        stock: p.stock,
        weight: p.weight,
        width: p.dimensions.width,
        height: p.dimensions.height,
        depth: p.dimensions.depth,
        warrantyInformation: p.warrantyInformation,
        shippingInformation: p.shippingInformation,
        returnPolicy: p.returnPolicy,
        minimumOrderQuantity: p.minimumOrderQuantity,
        availabilityStatus: p.availabilityStatus,
        barcode: p.meta.barcode,
        thumbnail: p.thumbnail,
        categoryId,
        brandId,
        tags: {
          connect: p.tags
            .map((t) => tagMap.get(t))
            .filter((id): id is string => !!id)
            .map((id) => ({ id })),
        },
      },
    });

    if (p.images.length > 0) {
      await prisma.productImage.createMany({
        data: p.images.map((url, idx) => ({
          url,
          displayOrder: idx,
          productId: product.id,
        })),
      });
    }

    if (p.reviews.length > 0) {
      await prisma.productReview.createMany({
        data: p.reviews.map((r) => ({
          rating: r.rating,
          comment: r.comment,
          reviewerName: r.reviewerName,
          reviewerEmail: r.reviewerEmail,
          date: new Date(r.date),
          productId: product.id,
        })),
      });
    }
  }

  const productCount = await prisma.product.count();
  const categoryCount = await prisma.category.count();
  const brandCount = await prisma.brand.count();
  const reviewCount = await prisma.productReview.count();
  const imageCount = await prisma.productImage.count();
  const tagCount = await prisma.productTag.count();

  console.log(`\nSeed complete:`);
  console.log(`  ${categoryCount} categories`);
  console.log(`  ${brandCount} brands`);
  console.log(`  ${tagCount} tags`);
  console.log(`  ${productCount} products`);
  console.log(`  ${imageCount} product images`);
  console.log(`  ${reviewCount} product reviews`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
