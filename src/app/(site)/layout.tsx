import { Footer } from "@/components/public/Footer";
import { Nav } from "@/components/public/Nav";
import { getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <div id="top" className="grain relative flex min-h-dvh flex-col overflow-x-clip">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <Nav brand={settings.brandName} />
      <main id="main" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <Footer settings={settings} />
    </div>
  );
}
