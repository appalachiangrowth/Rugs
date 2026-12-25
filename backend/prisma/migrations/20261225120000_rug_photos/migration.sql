-- AlterTable
ALTER TABLE "rugs" ADD COLUMN     "repeatMode" VARCHAR(8) NOT NULL DEFAULT 'auto',
ADD COLUMN     "tiledPicture" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "unit" VARCHAR(2) NOT NULL DEFAULT 'ft',
ALTER COLUMN "widthFt" SET DATA TYPE DECIMAL(7,4),
ALTER COLUMN "lengthFt" SET DATA TYPE DECIMAL(7,4);

-- CreateTable
CREATE TABLE "rug_photos" (
    "id" SERIAL NOT NULL,
    "rugId" INTEGER,
    "url" VARCHAR(200) NOT NULL,
    "thumbUrl" VARCHAR(200) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "tag" VARCHAR(10) NOT NULL DEFAULT 'detail',
    "caption" VARCHAR(120),
    "isCover" BOOLEAN NOT NULL DEFAULT false,
    "spanFt" DECIMAL(6,3),
    "corners" JSONB,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rug_photos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "rug_photos_rugId_sortOrder_idx" ON "rug_photos"("rugId", "sortOrder");

-- AddForeignKey
ALTER TABLE "rug_photos" ADD CONSTRAINT "rug_photos_rugId_fkey" FOREIGN KEY ("rugId") REFERENCES "rugs"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Photos uploaded before rugs could have several: each becomes its rug's main photo. Nothing is deleted.
INSERT INTO "rug_photos" ("rugId", "url", "thumbUrl", "tag", "isCover", "corners")
SELECT "id", "originalUrl", "originalUrl", 'cover', true, "corners" FROM "rugs" WHERE "originalUrl" IS NOT NULL;
