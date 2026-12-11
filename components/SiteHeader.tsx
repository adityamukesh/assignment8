import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="wordmark">
        Kyun<span lang="hi">क्यों?</span>
      </Link>
      <nav>
        <Link href="/studies">My studies</Link>
      </nav>
    </header>
  );
}
