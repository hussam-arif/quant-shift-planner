-- Changes now belong to a real date, no longer to a position in a fixed week.
-- The old test changes have no date, so they are removed first.
DELETE FROM "AttendanceChange";
DELETE FROM "RequestChange";

-- DropIndex
DROP INDEX "AttendanceChange_visitor_employeeId_day_key";

-- AlterTable
ALTER TABLE "AttendanceChange" DROP COLUMN "day",
ADD COLUMN     "date" DATE NOT NULL;

-- AlterTable
ALTER TABLE "RequestChange" DROP COLUMN "firstDay",
DROP COLUMN "lastDay",
ADD COLUMN     "firstDay" DATE NOT NULL,
ADD COLUMN     "lastDay" DATE NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceChange_visitor_employeeId_date_key" ON "AttendanceChange"("visitor", "employeeId", "date");
