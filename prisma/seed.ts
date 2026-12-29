// Fills the database with our invented data. You can run it as often as you like:
// it empties the table first, so there are never two copies.
import { teams } from "@/data/factory";
import { db } from "@/lib/db";

async function main() {
  await db.team.deleteMany();

  const result = await db.team.createMany({
    data: teams.map(({ shop, shift, planned, minimum }) => ({
      shop,
      shift,
      planned,
      minimum,
    })),
  });

  console.log(`Saved ${result.count} teams.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
