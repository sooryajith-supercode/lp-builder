import { Topbar } from "@/components/dashboard/Topbar";
import { PagesTable } from "@/components/dashboard/PagesTable";
import { readDB } from "@/lib/db";

export default async function PagesPage() {
  const db = await readDB();
  return (
    <>
      <Topbar title="Pages" />
      <PagesTable initialPages={db.pages} />
    </>
  );
}
