import { PageHeader } from "@/components/ui/Layout";
import { AgentPortal } from "@/components/programs/AgentPortal";

export const metadata = { title: "Agent portal" };

export default function AgentPortalPage() {
  return (
    <>
      <PageHeader
        station="Programs · Agent portal"
        title="The agent portal."
        lede="Record sales, follow commission and open the tools you use at the counter. Every figure here is sample data, saved only in this browser."
      />
      <AgentPortal />
    </>
  );
}
