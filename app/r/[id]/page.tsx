import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReportView } from "@/components/ReportView.tsx";
import { SiteHeader } from "@/components/SiteHeader.tsx";
import { getLatestReport, getStudy } from "@/lib/studies.ts";

export const metadata: Metadata = { title: "Report" };

// The read-only report that an owner has chosen to make public.
export default async function PublicReportPage({ params }: PageProps<"/r/[id]">) {
  const study = await getStudy((await params).id);
  const latest = study?.report_public ? await getLatestReport(study.id) : null;
  if (!study || !latest) notFound();

  return (
    <>
      <SiteHeader />
      <main className="page">
        {study.is_sample && (
          <p className="sample">
            This is a sample. The answers were written to show how AskWhy works and do not come from real people.
          </p>
        )}
        <h1>{study.title}</h1>
        <p className="lead">{study.goal}</p>
        <ReportView report={latest.report} />
      </main>
    </>
  );
}
