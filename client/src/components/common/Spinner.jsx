export function Spinner({ label = "Loading..." }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[200px] flex-col items-center justify-center gap-4 px-4 py-8"
    >
      <div className="plain-card flex flex-col items-center gap-3.5 px-7 py-5">
        <div
          aria-hidden="true"
          className="relative flex h-14 w-24 items-stretch rounded-[6px] border-2 border-[var(--ink)] bg-[var(--leather)] p-1 shadow-[2px_2px_0_var(--ink)]"
        >
          <div className="relative flex-1 rounded-l-[3px] border-r border-[var(--ink)] bg-[var(--paper)] px-2 py-2">
            <span className="block h-[2px] w-full rounded bg-[var(--line)]" />
            <span className="mt-1.5 block h-[2px] w-3/4 rounded bg-[var(--line)]" />
            <span className="mt-1.5 block h-[3px] w-full rounded bg-[var(--hl)]" />
            <span className="mt-1.5 block h-[2px] w-2/3 rounded bg-[var(--line)]" />
          </div>

          <div className="relative flex-1 rounded-r-[3px] bg-[var(--paper)] px-2 py-2">
            <span className="block h-[2px] w-full rounded bg-[var(--line)]" />
            <span className="mt-1.5 block h-[2px] w-4/5 rounded bg-[var(--line)]" />
            <span className="mt-1.5 block h-[2px] w-full rounded bg-[var(--line)]" />
            <span className="mt-1.5 block h-[2px] w-1/2 rounded bg-[var(--line)]" />

            <div className="nb-loader-page absolute inset-0 rounded-r-[3px] border border-[var(--line)] bg-[var(--paper)] px-2 py-2 shadow-sm">
              <span className="block h-[2px] w-full rounded bg-[var(--margin)] opacity-45" />
              <span className="mt-1.5 block h-[2px] w-4/5 rounded bg-[var(--line)]" />
              <span className="mt-1.5 block h-[3px] w-full rounded bg-[var(--hl)] opacity-80" />
            </div>
          </div>
        </div>

        <div className="w-36 overflow-hidden rounded-full border border-[var(--ink)] bg-[var(--tan)] p-[2px]">
          <div
            aria-hidden="true"
            className="nb-loader-sweep h-1.5 w-14 rounded-full bg-[var(--cocoa)]"
          />
        </div>

        <span className="font-script text-[24px] leading-none font-bold text-[var(--ink)]">
          {label}
        </span>
      </div>
    </div>
  );
}
