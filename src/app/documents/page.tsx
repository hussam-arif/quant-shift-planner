"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Pager } from "@/components/Pager";
import { PageHeader } from "@/components/PageHeader";
import { PersonLink } from "@/components/PersonLink";
import { usePlanner } from "@/components/PlannerProvider";
import { Segmented } from "@/components/Segmented";
import { shops, today, type StaffDocument } from "@/data/factory";
import { dayText, moveWorkdays } from "@/lib/calendar";
import { plural } from "@/lib/format";

const ROWS_PER_PAGE = 15;

// The four filters. Each one is a rule that says yes or no for a document.
const filters = {
  Overdue: (d: StaffDocument) => !d.received && d.dueDay < today,
  Missing: (d: StaffDocument) => !d.received,
  Received: (d: StaffDocument) => d.received,
  All: () => true,
};
type Filter = keyof typeof filters;

export default function DocumentsPage() {
  const { documents, setReceived, calendar } = usePlanner();
  // Day 4 is today, day 5 the next working day.
  const dueText = (dueDay: number) =>
    dueDay === today
      ? "Today"
      : dayText(moveWorkdays(calendar.today, dueDay - today));
  const [filter, setFilter] = useState<Filter>("Missing");
  const [shop, setShop] = useState("All shops");
  const [page, setPage] = useState(0);

  const inShop = documents.filter(
    (document) => shop === "All shops" || document.employee.shop === shop,
  );
  const rows = inShop.filter(filters[filter]);
  const missing = inShop.filter(filters.Missing).length;
  const overdue = inShop.filter(filters.Overdue).length;

  const pageCount = Math.max(1, Math.ceil(rows.length / ROWS_PER_PAGE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = rows.slice(
    currentPage * ROWS_PER_PAGE,
    (currentPage + 1) * ROWS_PER_PAGE,
  );

  return (
    <>
      <PageHeader
        title={
          missing === 0
            ? "All documents are here"
            : `${plural(missing, "document")} missing`
        }
        text="In this demo, a sick note is due three working days after the first sick day. The page stores only whether a note arrived, never the reason for the sickness."
        figures={[
          { value: String(overdue), label: "overdue" },
          {
            value: String(inShop.filter(filters.Received).length),
            label: "received",
          },
        ]}
      />

      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-4">
        <Segmented
          label="Show"
          options={Object.keys(filters) as Filter[]}
          value={filter}
          onChange={(name) => {
            setFilter(name);
            setPage(0);
          }}
          counts={{
            Overdue: overdue,
            Missing: missing,
            Received: inShop.filter(filters.Received).length,
            All: inShop.length,
          }}
        />
        <select
          aria-label="Shop"
          value={shop}
          onChange={(event) => {
            setShop(event.target.value);
            setPage(0);
          }}
          className="field"
        >
          {["All shops", ...shops].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>

      <div className="panel relative mt-4 overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-line text-steel">
              <th className="py-2 pr-4 font-medium">Employee</th>
              <th className="px-3 font-medium">Shop and shift</th>
              <th className="px-3 font-medium">Document</th>
              <th className="px-3 font-medium">Due</th>
              <th className="px-3 font-medium">Status</th>
              <th className="pl-3">
                <span className="sr-only">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((document) => {
              const late = filters.Overdue(document);
              return (
                <tr key={document.id} className="border-b border-line">
                  <td className="py-2 pr-4">
                    <PersonLink id={document.employee.id} />
                  </td>
                  <td className="px-3 whitespace-nowrap">
                    {document.employee.shop}, {document.employee.shift}
                  </td>
                  <td className="px-3 whitespace-nowrap">{document.kind}</td>
                  <td className="px-3 whitespace-nowrap">
                    {dueText(document.dueDay)}
                  </td>
                  <td
                    className={`px-3 font-semibold ${
                      document.received
                        ? "text-ok"
                        : late
                          ? "text-short"
                          : "text-tight"
                    }`}
                  >
                    {document.received
                      ? "Received"
                      : late
                        ? "Overdue"
                        : "Missing"}
                  </td>
                  <td className="py-2 pl-3 text-right">
                    <button
                      onClick={() =>
                        setReceived(document.id, !document.received)
                      }
                      aria-label={`Mark ${document.kind} of ${document.employee.id} as ${document.received ? "missing" : "received"}`}
                      className="button text-sm"
                    >
                      <Icon
                        name={document.received ? "undo" : "check"}
                        className="size-4"
                      />
                      {document.received
                        ? "Mark as missing"
                        : "Mark as received"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="py-6">
            No documents here. Pick another filter or shop.
          </p>
        )}
      </div>

      <Pager page={currentPage} pageCount={pageCount} onChange={setPage} />
    </>
  );
}
