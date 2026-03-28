-- CreateEnum
CREATE TYPE "aeon"."Currency" AS ENUM ('usd', 'eur', 'yen', 'lbp', 'trl');

-- CreateTable
CREATE TABLE "aeon"."User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL,
    "resetPasswordToken" TEXT NOT NULL,
    "emailToken" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aeon"."Credential" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "password" TEXT NOT NULL,

    CONSTRAINT "Credential_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aeon"."Product" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "price" TEXT NOT NULL,
    "weight" TEXT NOT NULL,
    "currency" "aeon"."Currency" NOT NULL,
    "image" TEXT NOT NULL DEFAULT 'http://firebase/img.png',
    "productCategoryId" TEXT,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aeon"."ProductCategory" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,

    CONSTRAINT "ProductCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aeon"."Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "aeon"."User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "aeon"."User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Credential_userId_key" ON "aeon"."Credential"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Product_name_key" ON "aeon"."Product"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Category_name_key" ON "aeon"."Category"("name");

-- AddForeignKey
ALTER TABLE "aeon"."Product" ADD CONSTRAINT "Product_userId_fkey" FOREIGN KEY ("userId") REFERENCES "aeon"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aeon"."ProductCategory" ADD CONSTRAINT "ProductCategory_productId_fkey" FOREIGN KEY ("productId") REFERENCES "aeon"."Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aeon"."ProductCategory" ADD CONSTRAINT "ProductCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "aeon"."Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
