import { Footer } from "@/components/public/Footer";
import { Nav } from "@/components/public/Nav";
import { getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <div className="grain relative flex min-h-dvh flex-col overflow-x-clip">
      <Nav brand={settings.brandName} />
      <main className="flex-1">{children}</main>
      <Footer settings={settings} />
    </div>
  );
}
