import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="wordmark">
        AskWhy
      </Link>
      <nav>
        <Link href="/studies">My studies</Link>
      </nav>
    </header>
  );
}
