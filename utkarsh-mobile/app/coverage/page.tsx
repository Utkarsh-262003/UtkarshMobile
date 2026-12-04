import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/ui/Layout";
import { CoverageFromQuery, CoverageView } from "@/components/connect/CoverageView";
import { NetworkGuide } from "@/components/connect/NetworkGuide";

export const metadata: Metadata = { title: "Coverage" };

export default function CoveragePage() {
  return (
    <>
      <PageHeader
        station="Get connected · Coverage"
        title="Know your signal before you switch."
        lede="Type a ZIP code to see the network there, how strong it is outdoors and indoors, and typical download speeds. Every result here is a sample estimate."
      />
      {/* ?zip= is read in the client; the fallback is the same view with an empty board and a quiet Section II. */}
      <Suspense fallback={<CoverageView placeholder />}>
        <CoverageFromQuery />
      </Suspense>
      <Section numeral="III." id="layers" title="What the networks mean" intro="Three layers, from fastest to farthest-reaching. Your phone picks the best one it can see, on its own.">
        <NetworkGuide />
      </Section>
    </>
  );
}
