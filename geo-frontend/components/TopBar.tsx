import Button from "./Button";

export default function TopBar() {
  return (
    <div className="flex h-14 items-center justify-end gap-3 border-b border-hairline px-6">
      <Button variant="ghost" title="Docs — coming soon" disabled>
        Docs
      </Button>
      <Button variant="ghost" title="Support — coming soon" disabled>
        Support
      </Button>
      <div
        title="Account settings — coming soon"
        className="flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-full bg-hairline text-xs text-ink2"
      >
        A
      </div>
    </div>
  );
}
