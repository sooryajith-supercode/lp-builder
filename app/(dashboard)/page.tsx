import Link from "next/link";
import { ArrowRight, Blocks, CheckCircle2, Circle, FileText, Globe, Type } from "lucide-react";
import { Topbar } from "@/components/dashboard/Topbar";
import { readDB } from "@/lib/db";

export default async function OverviewPage() {
  const db = await readDB();
  const siteDone = Boolean(db.site.companyName && db.site.description);
  const typoDone =
    db.typography.colors.primary !== "#002349" || db.typography.headingFont !== "Inter" || db.typography.bodyFont !== "Inter";
  const published = db.pages.filter((p) => p.status === "published").length;

  const steps = [
    { done: siteDone, title: "Add your website details", text: "Company, services, audience and tone.", href: "/website", icon: Globe },
    { done: typoDone, title: "Set fonts and colours", text: "Match your main website.", href: "/typography", icon: Type },
    { done: db.blocks.length > 0, title: "Check your blocks", text: "Navbar, footer and footnote.", href: "/blocks", icon: Blocks },
    { done: db.pages.length > 0, title: "Create your first page", text: "Type, paste a URL or upload a document.", href: "/pages", icon: FileText },
  ];

  const stats = [
    { label: "Pages", value: db.pages.length },
    { label: "Published", value: published },
    { label: "Drafts", value: db.pages.length - published },
    { label: "Blocks", value: db.blocks.length },
  ];

  return (
    <>
      <Topbar title="Overview" />
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-5xl px-6 py-8 md:px-8">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="card p-5">
                <p className="text-sm text-slate-500">{s.label}</p>
                <p className="mt-1 text-3xl font-semibold text-navy">{s.value}</p>
              </div>
            ))}
          </div>

          <h2 className="mb-3 mt-10 text-lg font-medium text-navy">Get started</h2>
          <ol className="card divide-y divide-slate-100">
            {steps.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className="flex items-center gap-4 px-5 py-4 hover:bg-gold-50">
                  {s.done ? (
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-gold" aria-label="Done" />
                  ) : (
                    <Circle className="h-6 w-6 shrink-0 text-slate-300" aria-label="Not done" />
                  )}
                  <s.icon className="h-5 w-5 shrink-0 text-navy" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-slate-900">{s.title}</span>
                    <span className="block text-sm text-slate-500">{s.text}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden />
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </>
  );
}
