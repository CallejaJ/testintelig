import { cacheLife } from "next/cache";
import { t } from "@/lib/strings";
import { AUTHOR, VERSION } from "@/lib/site";

// The year is cached so the footer stays in the static shell (Cache Components forbid a bare `new Date()`).
async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

// Shared footer: © year · Diseño Web Málaga · version · beta label.
export default async function SiteFooter() {
  const year = await currentYear();
  return (
    <footer className="site-footer">
      <span>
        © {year} ·{" "}
        <a href={AUTHOR.url} target="_blank" rel="noopener noreferrer">
          Diseño Web Málaga
        </a>{" "}
        · v{VERSION} · {t.footerBeta}
      </span>
    </footer>
  );
}
