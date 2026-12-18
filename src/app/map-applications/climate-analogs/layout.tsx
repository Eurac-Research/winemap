import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Climate Analogs",
  description:
    "Find European PDOs whose present-day climate resembles a reference wine region's future climate.",
  path: "/map-applications/climate-analogs",
});
export default function ClimateAnalogsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
