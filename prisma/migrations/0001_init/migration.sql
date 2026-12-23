-- Focus Optics BD — Initial MySQL Migration (Reference matching prisma/schema.prisma)
-- Apply via: npx prisma migrate deploy (after configuring DATABASE_URL)

CREATE TABLE IF NOT EXISTS `Role` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(60) NOT NULL,
  `description` VARCHAR(255) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `Role_name_key`(`name`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `User` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(191) NOT NULL,
  `passwordHash` VARCHAR(255) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `phone` VARCHAR(32) NULL,
  `emailVerifiedAt` DATETIME(3) NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `roleId` INT NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `User_email_key`(`email`),
  INDEX `User_roleId_idx`(`roleId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `User_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `Role`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Brand` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `slug` VARCHAR(140) NOT NULL,
  `logoUrl` VARCHAR(500) NULL,
  `bannerUrl` VARCHAR(500) NULL,
  `description` TEXT NULL,
  `tier` VARCHAR(40) NOT NULL DEFAULT 'Designer',
  `isLensBrand` BOOLEAN NOT NULL DEFAULT false,
  `featured` BOOLEAN NOT NULL DEFAULT false,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `seoTitle` VARCHAR(160) NULL,
  `metaDescription` VARCHAR(320) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `Brand_name_key`(`name`),
  UNIQUE INDEX `Brand_slug_key`(`slug`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Category` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `nameBn` VARCHAR(120) NULL,
  `slug` VARCHAR(140) NOT NULL,
  `parentId` INT NULL,
  `description` TEXT NULL,
  `imageUrl` VARCHAR(500) NULL,
  `sortOrder` INT NOT NULL DEFAULT 0,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `seoTitle` VARCHAR(160) NULL,
  `metaDescription` VARCHAR(320) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `Category_slug_key`(`slug`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Product` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `brandId` INT NOT NULL,
  `categoryId` INT NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `titleBn` VARCHAR(200) NULL,
  `slug` VARCHAR(220) NOT NULL,
  `modelNumber` VARCHAR(80) NOT NULL,
  `sku` VARCHAR(80) NOT NULL,
  `barcode` VARCHAR(80) NULL,
  `gender` ENUM('MEN', 'WOMEN', 'KIDS', 'UNISEX') NOT NULL DEFAULT 'UNISEX',
  `description` TEXT NOT NULL,
  `price` DECIMAL(12, 2) NOT NULL,
  `salePrice` DECIMAL(12, 2) NULL,
  `frameShape` VARCHAR(60) NOT NULL,
  `frameMaterial` VARCHAR(80) NOT NULL,
  `rimType` VARCHAR(40) NOT NULL DEFAULT 'Full Rim',
  `frameSize` VARCHAR(30) NOT NULL DEFAULT 'Medium',
  `lensWidthMm` INT NOT NULL,
  `bridgeWidthMm` INT NOT NULL,
  `templeLengthMm` INT NOT NULL,
  `polarized` BOOLEAN NOT NULL DEFAULT false,
  `photochromic` BOOLEAN NOT NULL DEFAULT false,
  `rxCompatible` BOOLEAN NOT NULL DEFAULT true,
  `countryOfOrigin` VARCHAR(80) NOT NULL DEFAULT 'Italy',
  `warrantyMonths` INT NOT NULL DEFAULT 12,
  `isTrending` BOOLEAN NOT NULL DEFAULT false,
  `isBestSeller` BOOLEAN NOT NULL DEFAULT false,
  `isNewArrival` BOOLEAN NOT NULL DEFAULT false,
  `isFeatured` BOOLEAN NOT NULL DEFAULT false,
  `isArchived` BOOLEAN NOT NULL DEFAULT false,
  `popularityScore` INT NOT NULL DEFAULT 0,
  `seoTitle` VARCHAR(160) NULL,
  `metaDescription` VARCHAR(320) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `Product_slug_key`(`slug`),
  UNIQUE INDEX `Product_sku_key`(`sku`),
  PRIMARY KEY (`id`),
  CONSTRAINT `Product_brandId_fkey` FOREIGN KEY (`brandId`) REFERENCES `Brand`(`id`),
  CONSTRAINT `Product_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `Category`(`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Note: Run `npx prisma migrate dev --name init` on your MySQL host to generate full tables matching all models in prisma/schema.prisma.
