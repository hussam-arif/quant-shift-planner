-- CreateTable
CREATE TABLE "AttendanceChange" (
    "id" SERIAL NOT NULL,
    "visitor" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "day" INTEGER NOT NULL,
    "status" TEXT,
    "hours" DOUBLE PRECISION,

    CONSTRAINT "AttendanceChange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceChange_visitor_employeeId_day_key" ON "AttendanceChange"("visitor", "employeeId", "day");
