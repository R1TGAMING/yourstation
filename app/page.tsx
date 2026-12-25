import type { Metadata } from "next";
import { HomeContent } from "@/components/home-content";
import { SITE_DESCRIPTION, SITE_TITLE, buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  path: "/",
  absoluteTitle: true,
});

export default function Home() {
  return (
    <>
      <div className="sr-only">
        <h1>{SITE_TITLE}</h1>
        <p>{SITE_DESCRIPTION}</p>
      </div>
      <HomeContent />
    </>
  );
}
