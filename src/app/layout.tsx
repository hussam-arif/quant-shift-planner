import type { Metadata } from "next";
import { Instrument_Sans, Sora } from "next/font/google";
import { AssemblyHall } from "@/components/AssemblyHall";
import { DatabaseNotice } from "@/components/DatabaseNotice";
import { DataProvider } from "@/components/DataProvider";
import { PlannerProvider } from "@/components/PlannerProvider";
import { Sidebar } from "@/components/Sidebar";
import { company } from "@/config/company";
import "./globals.css";

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: company.appName,
  description: "Who is working, sick or on vacation in each shop and shift.",
};

// The frame around every page: menu on the left, page on the right.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${instrument.variable} ${sora.variable} antialiased`}
    >
      <body className="font-sans">
        <AssemblyHall className="fixed inset-0 -z-10 h-full w-full " />
        <DataProvider>
          <PlannerProvider>
            <div className="lg:flex">
              <Sidebar />
              <div className="flex min-h-screen min-w-0 flex-1 flex-col px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-8">
                <main className="mx-auto w-full max-w-[110rem] flex-1">
                  <DatabaseNotice />
                  {children}
                </main>
                <footer className="mx-auto mt-14 w-full max-w-[110rem] text-sm text-steel">
                  {company.disclaimer}
                </footer>
              </div>
            </div>
          </PlannerProvider>
        </DataProvider>
      </body>
    </html>
  );
}
