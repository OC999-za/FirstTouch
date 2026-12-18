"use client"

import * as React from "react"
import { CheckIcon, ChevronsUpDownIcon, XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"

/**
 * A searchable combobox, composed the same way as shadcn's Combobox docs
 * (Combobox > ComboboxInput / ComboboxContent > ComboboxEmpty, ComboboxList
 * > ComboboxGroup + ComboboxSeparator > ComboboxItem), including a
 * `showClear` prop.
 *
 * Built on this project's existing Popover (radix-ui) instead of adding
 * `@base-ui/react` + `cmdk` as new dependencies purely for one component —
 * same API surface, no new packages to install.
 */

const ComboboxContext = React.createContext(null);

function useComboboxContext() {
  const ctx = React.useContext(ComboboxContext);
  if (!ctx) throw new Error("Combobox subcomponents must be used inside <Combobox>");
  return ctx;
}

function Combobox({ value, onValueChange, showClear = false, disabled = false, children }) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [isEmpty, setIsEmpty] = React.useState(false);

  function handleOpenChange(next) {
    setOpen(next);
    if (!next) setSearch("");
  }

  const ctxValue = React.useMemo(
    () => ({
      value, onValueChange, showClear, disabled,
      open, setOpen: handleOpenChange,
      search, setSearch,
      isEmpty, setIsEmpty,
    }),
    [value, onValueChange, showClear, disabled, open, search, isEmpty]
  );

  return (
    <ComboboxContext.Provider value={ctxValue}>
      <Popover open={open} onOpenChange={handleOpenChange}>
        {children}
      </Popover>
    </ComboboxContext.Provider>
  );
}

function ComboboxInput({ placeholder, className }) {
  const { value, onValueChange, showClear, disabled, open, setOpen, search, setSearch } = useComboboxContext();

  return (
    <PopoverAnchor asChild>
      <div className={cn("relative flex items-center", className)}>
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          placeholder={placeholder}
          value={open ? search : (value || "")}
          onChange={(e) => {
            setSearch(e.target.value);
            if (!open) setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          className="flex h-9 w-full rounded-3xl border border-transparent bg-input/50 py-1 pr-16 pl-3 text-sm text-white outline-none transition-colors placeholder:text-white/50 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <div className="absolute flex items-center gap-1 right-2">
          {showClear && value && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onValueChange("");
                setSearch("");
              }}
              className="rounded-full p-0.5 text-white/60 hover:text-white hover:bg-white/10"
              aria-label="Clear selection"
            >
              <XIcon className="w-3.5 h-3.5" />
            </button>
          )}
          <ChevronsUpDownIcon className="w-4 h-4 text-white/50" />
        </div>
      </div>
    </PopoverAnchor>
  );
}

function ComboboxContent({ className, children }) {
  return (
    <PopoverContent
      className={cn("w-(--radix-popover-anchor-width) max-h-80 overflow-y-auto p-1", className)}
      onOpenAutoFocus={(e) => e.preventDefault()}
    >
      {children}
    </PopoverContent>
  );
}

function ComboboxEmpty({ children = "No results found." }) {
  const { isEmpty } = useComboboxContext();
  if (!isEmpty) return null;
  return <div className="px-3 py-6 text-sm text-center text-muted-foreground">{children}</div>;
}

function itemText(child) {
  if (!React.isValidElement(child)) return "";
  const { textValue, value: v, children: c } = child.props;
  return String(textValue ?? (typeof c === "string" ? c : v) ?? "");
}

function ComboboxList({ children, className }) {
  const { search, setIsEmpty } = useComboboxContext();
  const searchLower = search.trim().toLowerCase();

  const processed = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;

    if (child.type === ComboboxGroup) {
      const groupItems = React.Children.toArray(child.props.children).filter(
        (gc) => React.isValidElement(gc) && gc.type === ComboboxItem
      );
      const visibleItems = searchLower
        ? groupItems.filter((gc) => itemText(gc).toLowerCase().includes(searchLower))
        : groupItems;
      if (visibleItems.length === 0) return;
      processed.push(
        <ComboboxGroup key={child.key ?? child.props.heading} heading={child.props.heading}>
          {visibleItems}
        </ComboboxGroup>
      );
    } else if (child.type === ComboboxSeparator) {
      const prev = processed[processed.length - 1];
      if (prev && prev.type === ComboboxGroup) processed.push(child);
    } else if (child.type === ComboboxItem) {
      if (!searchLower || itemText(child).toLowerCase().includes(searchLower)) processed.push(child);
    } else {
      processed.push(child);
    }
  });

  while (processed.length && processed[processed.length - 1]?.type === ComboboxSeparator) {
    processed.pop();
  }

  const hasAnyItem = processed.some((c) => c.type === ComboboxGroup || c.type === ComboboxItem);

  React.useEffect(() => {
    setIsEmpty(!hasAnyItem);
  }, [hasAnyItem, setIsEmpty]);

  if (!hasAnyItem) return null;

  return <div className={cn("space-y-0.5", className)}>{processed}</div>;
}

function ComboboxGroup({ heading, children }) {
  return (
    <div role="group">
      {heading && <ComboboxLabel>{heading}</ComboboxLabel>}
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function ComboboxLabel({ children }) {
  return (
    <div className="px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground">
      {children}
    </div>
  );
}

function ComboboxSeparator() {
  return <div className="h-px mx-1 my-1 bg-border" />;
}

function ComboboxItem({ value: itemValue, children, textValue, disabled }) {
  const { value, onValueChange, setOpen, setSearch } = useComboboxContext();
  const isSelected = value === itemValue;

  return (
    <div
      role="option"
      aria-selected={isSelected}
      aria-disabled={disabled}
      onClick={() => {
        if (disabled) return;
        onValueChange(isSelected ? "" : itemValue);
        setSearch("");
        setOpen(false);
      }}
      className={cn(
        "flex cursor-pointer items-center justify-between rounded-2xl px-3 py-2 text-sm text-popover-foreground hover:bg-accent hover:text-accent-foreground",
        isSelected && "bg-accent/70",
        disabled && "pointer-events-none opacity-50"
      )}
    >
      <span>{children}</span>
      {isSelected && <CheckIcon className="w-4 h-4 shrink-0" />}
    </div>
  );
}

export {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxList,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxSeparator,
  ComboboxItem,
};