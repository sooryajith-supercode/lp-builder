import { Topbar } from "@/components/dashboard/Topbar";
import { TypographyForm } from "@/components/dashboard/TypographyForm";
import { readDB } from "@/lib/db";

export default async function TypographyPage() {
  const db = await readDB();
  return (
    <>
      <Topbar title="Typography" />
      <TypographyForm initial={db.typography} />
    </>
  );
}
