/**
 * Focus Optics BD — Safe Prisma MySQL Seed Script
 *
 * Usage on Hostinger / local MySQL:
 *   DATABASE_URL="mysql://..." ADMIN_INITIAL_PASSWORD="..." npm run db:seed
 *
 * NOTE: Never hardcode production admin passwords in source code.
 * Demo catalog records are clearly labeled as demo fixtures.
 */
import crypto from 'node:crypto';
import {BRAND_CATALOG, CATEGORY_CATALOG, LENS_BRANDS, LENS_OPTIONS, LENS_TYPES, DEMO_PRODUCTS} from '../server/seedData.js';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

async function runSeed() {
  if (!process.env.DATABASE_URL) {
    console.log('DATABASE_URL is not set. Skipping Prisma MySQL seed (preview runs with the built-in demo store).');
    return;
  }

  // Dynamic import keeps preview and CI type checks clean before `npm run db:generate` on MySQL host.
  const prismaModule = '@prisma/client';
  const {PrismaClient} = (await import(prismaModule)) as {PrismaClient: new () => any};
  const prisma = new PrismaClient();

  try {
    console.log('Seeding roles...');
    const adminRole = await prisma.role.upsert({
      where: {name: 'ADMIN'},
      update: {},
      create: {name: 'ADMIN', description: 'Full store administrator access'},
    });
    await prisma.role.upsert({
      where: {name: 'OPTOMETRIST'},
      update: {},
      create: {name: 'OPTOMETRIST', description: 'Prescription verification access'},
    });
    await prisma.role.upsert({
      where: {name: 'CUSTOMER'},
      update: {},
      create: {name: 'CUSTOMER', description: 'Customer storefront account'},
    });

    if (process.env.ADMIN_INITIAL_EMAIL && process.env.ADMIN_INITIAL_PASSWORD) {
      await prisma.user.upsert({
        where: {email: process.env.ADMIN_INITIAL_EMAIL.toLowerCase()},
        update: {},
        create: {
          email: process.env.ADMIN_INITIAL_EMAIL.toLowerCase(),
          name: 'Store Administrator',
          passwordHash: hashPassword(process.env.ADMIN_INITIAL_PASSWORD),
          roleId: adminRole.id,
          emailVerifiedAt: new Date(),
        },
      });
    }

    console.log(`Seeding ${BRAND_CATALOG.length} brands...`);
    const brandMap = new Map<string, number>();
    for (const brand of BRAND_CATALOG) {
      const record = await prisma.brand.upsert({
        where: {slug: brand.slug},
        update: {name: brand.name, tier: brand.tier, featured: brand.featured, isLensBrand: brand.isLensBrand},
        create: {
          name: brand.name,
          slug: brand.slug,
          description: brand.description,
          tier: brand.tier,
          isLensBrand: brand.isLensBrand,
          featured: brand.featured,
          seoTitle: `${brand.name} Eyewear in Bangladesh | Focus Optics BD`,
          metaDescription: brand.description,
        },
      });
      brandMap.set(brand.slug, record.id);
    }

    console.log(`Seeding ${CATEGORY_CATALOG.length} categories...`);
    const catMap = new Map<string, number>();
    for (const cat of CATEGORY_CATALOG) {
      const record = await prisma.category.upsert({
        where: {slug: cat.slug},
        update: {name: cat.name, nameBn: cat.nameBn, sortOrder: cat.sortOrder},
        create: {
          name: cat.name,
          nameBn: cat.nameBn,
          slug: cat.slug,
          description: cat.description,
          sortOrder: cat.sortOrder,
          seoTitle: `${cat.name} | Focus Optics BD`,
          metaDescription: cat.description,
        },
      });
      catMap.set(cat.slug, record.id);
    }

    console.log('Seeding lens configurator options...');
    for (const lb of LENS_BRANDS) {
      await prisma.lensBrand.upsert({
        where: {slug: lb.slug},
        update: {priceAddon: lb.priceAddon},
        create: {name: lb.name, slug: lb.slug, origin: lb.origin, description: lb.description, priceAddon: lb.priceAddon},
      });
    }
    for (const lt of LENS_TYPES) {
      await prisma.lensType.upsert({
        where: {slug: lt.slug},
        update: {basePrice: lt.basePrice},
        create: {name: lt.name, slug: lt.slug, description: lt.description, basePrice: lt.basePrice, sortOrder: lt.sortOrder},
      });
    }
    for (const lo of LENS_OPTIONS) {
      await prisma.lensOption.upsert({
        where: {code: lo.code},
        update: {priceAddon: lo.priceAddon},
        create: {category: lo.category, name: lo.name, code: lo.code, indexValue: lo.indexValue || null, priceAddon: lo.priceAddon},
      });
    }

    console.log(`Seeding ${DEMO_PRODUCTS.length} demo catalog products...`);
    for (const item of DEMO_PRODUCTS) {
      const brandId = brandMap.get(item.brandSlug);
      const categoryId = catMap.get(item.categorySlug);
      if (!brandId || !categoryId) continue;

      const created = await prisma.product.upsert({
        where: {slug: item.slug},
        update: {title: item.title, price: item.price, salePrice: item.salePrice},
        create: {
          brandId,
          categoryId,
          title: item.title,
          titleBn: item.titleBn,
          slug: item.slug,
          modelNumber: item.modelNumber,
          sku: item.sku,
          barcode: item.barcode,
          gender: item.gender.toUpperCase() as 'MEN' | 'WOMEN' | 'KIDS' | 'UNISEX',
          description: item.description,
          price: item.price,
          salePrice: item.salePrice,
          frameShape: item.frameShape,
          frameMaterial: item.frameMaterial,
          rimType: item.rimType,
          frameSize: item.frameSize,
          lensWidthMm: item.lensWidthMm,
          bridgeWidthMm: item.bridgeWidthMm,
          templeLengthMm: item.templeLengthMm,
          polarized: item.polarized,
          photochromic: item.photochromic,
          rxCompatible: item.rxCompatible,
          countryOfOrigin: item.countryOfOrigin,
          warrantyMonths: item.warrantyMonths,
          isTrending: item.isTrending,
          isBestSeller: item.isBestSeller,
          isNewArrival: item.isNewArrival,
          isFeatured: item.isFeatured,
          popularityScore: item.popularityScore,
        },
      });

      for (const variant of item.variants) {
        await prisma.productVariant.upsert({
          where: {sku: variant.sku},
          update: {stockQuantity: variant.stockQuantity, price: variant.price},
          create: {
            productId: created.id,
            sku: variant.sku,
            frameColor: variant.frameColor,
            frameColorHex: variant.frameColorHex,
            lensColor: variant.lensColor,
            lensColorHex: variant.lensColorHex,
            price: variant.price,
            salePrice: variant.salePrice,
            stockQuantity: variant.stockQuantity,
            imageUrl: variant.imageUrl,
          },
        });
      }
    }

    await prisma.coupon.upsert({
      where: {code: 'FOCUS10'},
      update: {},
      create: {
        code: 'FOCUS10',
        description: 'Demo launch welcome offer — 10% off eyewear frames',
        discountType: 'PERCENTAGE',
        value: 10,
        minOrderValue: 5000,
        maxDiscount: 3000,
        isActive: true,
      },
    });

    console.log('Seed complete.');
  } finally {
    await prisma.$disconnect();
  }
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
