import { Sidebar } from "@/components/dashboard/Sidebar";
import { readDB } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const db = await readDB();
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar companyName={db.site.companyName} />
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">{children}</main>
    </div>
  );
}
