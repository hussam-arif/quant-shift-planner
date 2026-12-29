-- CreateTable
CREATE TABLE "Team" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "shift" TEXT NOT NULL,
    "planned" INTEGER NOT NULL,
    "minimum" INTEGER NOT NULL,

    CONSTRAINT "Team_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Team_shop_shift_key" ON "Team"("shop", "shift");
