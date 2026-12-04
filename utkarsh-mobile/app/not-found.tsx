import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Layout";

export default function NotFound() {
  return (
    <div className="wrap" style={{ paddingBlock: "var(--s-9)" }}>
      <p className="label">Error 404 · Station not found</p>
      <EmptyState
        title="This stop isn't on the map."
        actions={
          <>
            <Button href="/" iconEnd="arrowRight">
              Back to the start
            </Button>
            <Button href="/help" variant="quiet">
              Help centre
            </Button>
          </>
        }
      >
        The page may have moved, or the link has a typo.
      </EmptyState>
    </div>
  );
}
