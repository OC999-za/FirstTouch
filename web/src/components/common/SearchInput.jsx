import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

/**
 * Search input with icon, used on tables and player lists.
 */
export default function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
}) {
  return (
    <div className="relative w-full md:w-80">
      <Search className="absolute w-4 h-4 -translate-y-1/2 left-3 top-1/2 text-muted-foreground" />
      <Input
        className="pl-9"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
      />
    </div>
  );
}
