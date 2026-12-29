-- CreateTable
CREATE TABLE "DocumentChange" (
    "id" SERIAL NOT NULL,
    "visitor" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "received" BOOLEAN NOT NULL,

    CONSTRAINT "DocumentChange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RequestChange" (
    "id" SERIAL NOT NULL,
    "visitor" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "firstDay" INTEGER NOT NULL,
    "lastDay" INTEGER NOT NULL,
    "status" TEXT NOT NULL,

    CONSTRAINT "RequestChange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DocumentChange_visitor_documentId_key" ON "DocumentChange"("visitor", "documentId");

-- CreateIndex
CREATE UNIQUE INDEX "RequestChange_visitor_requestId_key" ON "RequestChange"("visitor", "requestId");
