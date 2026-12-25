-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "admin_users" (
    "id" SERIAL NOT NULL,
    "email" VARCHAR(200) NOT NULL,
    "passwordHash" VARCHAR(200) NOT NULL,
    "tokenVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rugs" (
    "id" SERIAL NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "collection" VARCHAR(40) NOT NULL,
    "widthFt" DECIMAL(5,2) NOT NULL,
    "lengthFt" DECIMAL(5,2) NOT NULL,
    "pattern" VARCHAR(20) NOT NULL DEFAULT 'persian',
    "origin" VARCHAR(120) NOT NULL,
    "material" VARCHAR(160) NOT NULL,
    "availability" VARCHAR(80) NOT NULL DEFAULT 'Available',
    "description" TEXT,
    "knotDensity" VARCHAR(120),
    "imageUrl" VARCHAR(200) NOT NULL,
    "imageWidth" INTEGER NOT NULL,
    "imageHeight" INTEGER NOT NULL,
    "originalUrl" VARCHAR(200),
    "corners" JSONB,
    "hasFringe" BOOLEAN NOT NULL DEFAULT true,
    "samplePicture" BOOLEAN NOT NULL DEFAULT false,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "featuredOrder" INTEGER,
    "position" INTEGER NOT NULL DEFAULT 0,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rugs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_settings" (
    "id" INTEGER NOT NULL,
    "addressLine1" VARCHAR(160) NOT NULL DEFAULT '2214 Unit 1, 2 & 3 Electric Rd',
    "addressLine2" VARCHAR(160) NOT NULL DEFAULT 'Roanoke, VA 24018',
    "streetShort" VARCHAR(80) NOT NULL DEFAULT 'Electric Rd',
    "city" VARCHAR(80) NOT NULL DEFAULT 'Roanoke',
    "state" VARCHAR(80) NOT NULL DEFAULT 'Virginia',
    "mapsQuery" VARCHAR(240) NOT NULL DEFAULT '2214 Electric Rd, Roanoke, VA 24018',
    "phone" VARCHAR(40) NOT NULL DEFAULT '(540) 685‑4360',
    "hours" VARCHAR(120) NOT NULL DEFAULT 'Mon – Sat: 10 AM – 6 PM',
    "facebookUrl" VARCHAR(240) NOT NULL DEFAULT '',
    "instagramUrl" VARCHAR(240) NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_images" (
    "slot" VARCHAR(40) NOT NULL,
    "url" VARCHAR(200) NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "site_images_pkey" PRIMARY KEY ("slot")
);

-- CreateTable
CREATE TABLE "messages" (
    "id" SERIAL NOT NULL,
    "type" VARCHAR(20) NOT NULL,
    "name" VARCHAR(120),
    "email" VARCHAR(200),
    "phone" VARCHAR(40),
    "address" VARCHAR(240),
    "service" VARCHAR(80),
    "preferredDate" DATE,
    "preferredTime" VARCHAR(20),
    "message" TEXT,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "rugs_slug_key" ON "rugs"("slug");

-- CreateIndex
CREATE INDEX "rugs_position_idx" ON "rugs"("position");

