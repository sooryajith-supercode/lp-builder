import { Topbar } from "@/components/dashboard/Topbar";
import { WebsiteForm } from "@/components/dashboard/WebsiteForm";
import { readDB } from "@/lib/db";

export default async function WebsitePage() {
  const db = await readDB();
  return (
    <>
      <Topbar title="Website details" />
      <WebsiteForm initial={db.site} />
    </>
  );
}
