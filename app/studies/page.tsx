import type { Metadata } from "next";
import Link from "next/link";
import { AccessCode } from "@/components/AccessCode.tsx";
import { SiteHeader } from "@/components/SiteHeader.tsx";
import { getOwnerHash } from "@/lib/session.ts";
import { listStudies } from "@/lib/studies.ts";

export const metadata: Metadata = { title: "My studies" };

const STATUS = { draft: "Draft", open: "Open", closed: "Closed" };

export default async function StudiesPage() {
  const studies = await listStudies(await getOwnerHash());

  return (
    <>
      <SiteHeader />
      <main className="page">
        <div className="page-title">
          <h1>My studies</h1>
          <Link href="/" className="button">
            New study
          </Link>
        </div>

        {studies.length === 0 ? (
          <p className="empty">You have no studies in this browser yet. Start one, or use your access code below to open studies from another device.</p>
        ) : (
          <ul className="study-list">
            {studies.map((study) => (
              <li key={study.id}>
                <Link href={`/studies/${study.id}`}>{study.title}</Link>
                <span>
                  {STATUS[study.status]}
                  {study.status !== "draft" && `, ${study.finished} finished`}
                </span>
              </li>
            ))}
          </ul>
        )}

        <AccessCode hasStudies={studies.length > 0} />
      </main>
    </>
  );
}
