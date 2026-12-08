"use client";

import { Select as Base } from "@base-ui/react/select";
import { CheckIcon, ChevronDownIcon } from "@/components/icons";

/**
 * A dropdown with one option selected, on Base UI's Select. Its list is drawn in the page, unlike a native
 * <select>, whose list never shows in the recorded videos.
 */
export function Select<T extends string>({
  label,
  value,
  onChange,
  options,
  className = "",
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: string }[];
  className?: string;
}) {
  return (
    <Base.Root items={options} value={value} onValueChange={(next) => onChange(next as T)}>
      <Base.Trigger
        aria-label={label}
        className={`inline-flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-full bg-paper px-4 text-sm font-semibold ring-1 ring-line outline-none select-none [touch-action:manipulation] focus-visible:ring-2 focus-visible:ring-brand ${className}`}
      >
        <Base.Value />
        <Base.Icon className="text-muted">
          <ChevronDownIcon width={18} height={18} />
        </Base.Icon>
      </Base.Trigger>
      <Base.Portal>
        <Base.Positioner alignItemWithTrigger={false} sideOffset={6} align="start" className="z-50 outline-none">
          <Base.Popup className="min-w-(--anchor-width) origin-(--transform-origin) rounded-2xl bg-paper p-1 shadow-lg ring-1 ring-line transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Base.List>
              {options.map((option) => (
                <Base.Item
                  key={option.value}
                  value={option.value}
                  data-value={option.value}
                  className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-xl px-3 text-sm font-medium outline-none select-none data-highlighted:bg-cream data-selected:font-semibold"
                >
                  <Base.ItemText>{option.label}</Base.ItemText>
                  <Base.ItemIndicator>
                    <CheckIcon width={16} height={16} />
                  </Base.ItemIndicator>
                </Base.Item>
              ))}
            </Base.List>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
