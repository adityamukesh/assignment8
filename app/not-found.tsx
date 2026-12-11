import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader.tsx";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="page">
        <h1>We could not find that page</h1>
        <p className="lead">
          The link may be wrong, the study may have been deleted, or it belongs to another browser. If it is your study, open it with your
          access code.
        </p>
        <Link href="/studies" className="button">
          Go to my studies
        </Link>
      </main>
    </>
  );
}
