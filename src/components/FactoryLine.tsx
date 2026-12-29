"use client";

import Link from "next/link";
import { useState } from "react";
import { CarStage } from "@/components/CarStage";
import { ShopDial } from "@/components/ShopDial";
import { usePlanner, type Level } from "@/components/PlannerProvider";
import { shops, type Team } from "@/data/factory";

export type TeamToday = Team & { present: number; level: Level };

const textColors: Record<Level, string> = {
  short: "text-short",
  tight: "text-tight",
  ok: "text-ok",
};

// The heart of the dashboard: the car grows from shop to shop,
// and each shop has a dial with its three shifts.
export function FactoryLine({ teams }: { teams: TeamToday[] }) {
  const { setShop, setShift, setBlock } = usePlanner();
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <div className="relative grid gap-x-4 gap-y-10 md:grid-cols-2 xl:grid-cols-5 xl:gap-x-0">
      {/* The light that runs along the whole line, on wide screens. */}
      <div className="absolute inset-x-0 top-16 hidden h-1 overflow-hidden motion-safe:xl:block">
        <div className="absolute h-full w-1/5 animate-run bg-linear-to-r from-transparent to-ember" />
      </div>
      {shops.map((shop) => {
        const rows = teams.filter((team) => team.shop === shop);
        const present = rows.reduce((sum, row) => sum + row.present, 0);
        const planned = rows.reduce((sum, row) => sum + row.planned, 0);
        const active = hovered?.startsWith(shop)
          ? hovered.slice(shop.length)
          : null;

        return (
          <section key={shop} aria-label={shop}>
            <div className="flex justify-center px-2">
              <CarStage shop={shop} />
            </div>
            <div className="h-1 bg-night-soft" />
            <h3 className="mt-4 text-center font-display font-semibold">
              {shop}
            </h3>
            <div className="mt-3 flex justify-center px-4">
              <ShopDial
                rings={rows.map((row) => ({ ...row, name: row.shift }))}
                active={active}
                center={present}
                label={`of ${planned}`}
              />
            </div>
            <ul className="mt-2 px-1">
              {rows.map((row) => (
                <li key={row.shift}>
                  <Link
                    href="/attendance"
                    onClick={() => {
                      setShop(row.shop);
                      setShift(row.shift);
                      setBlock(0);
                    }}
                    onMouseEnter={() => setHovered(shop + row.shift)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(shop + row.shift)}
                    onBlur={() => setHovered(null)}
                    className="grid grid-cols-[2.75rem_1fr_auto] whitespace-nowrap items-baseline gap-x-1.5 rounded-lg px-2 py-1.5 hover:bg-night-soft"
                  >
                    <span className="text-mist">{row.shift}</span>
                    <span className="font-semibold tabular-nums">
                      {row.present}
                      <span className="sr-only">
                        {" "}
                        present, minimum {row.minimum}
                      </span>
                    </span>
                    <span
                      className={`text-sm font-semibold ${textColors[row.level]}`}
                    >
                      {row.level === "short"
                        ? `${row.minimum - row.present} too few`
                        : `${row.present - row.minimum} spare`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
