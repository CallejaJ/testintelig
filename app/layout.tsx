import type { Metadata, Viewport } from "next";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import MotionProvider from "@/components/MotionProvider";
import { SITE_NAME } from "@/lib/site";
import { t } from "@/lib/strings";

export const metadata: Metadata = {
  title: { default: `${SITE_NAME}: test de razonamiento gratuito`, template: `%s | ${SITE_NAME}` },
  description: t.legend,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f172a",
};

const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='dark';}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <MotionProvider>
          <SiteHeader />
          <main className="wrap">{children}</main>
          <SiteFooter />
        </MotionProvider>
      </body>
    </html>
  );
}
