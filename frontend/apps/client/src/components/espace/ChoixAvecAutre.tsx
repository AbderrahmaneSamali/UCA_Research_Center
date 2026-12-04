import { useRef, useState } from "react";
import { Check, ChevronsUpDown, PenLine, X } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { correspond, trouverOption, type GroupeReferentiel } from "@/lib/uca-referentiel";
import { cn } from "@/lib/utils";
import { inputClass } from "./form";

const AUTRE = "__autre__";
const AUCUN = "__aucun__";

/**
 * A list to pick from (grade, établissement, laboratoire), with « Autre »
 * at the end for anything the list does not hold: a text box then opens
 * under it to type the name by hand. A value saved earlier that is not in
 * the list shows as « Autre » with its text, so nothing is lost.
 */
export function ChoixAvecAutre({
  id,
  label,
  value,
  onChange,
  groupes,
  placeholder = "Choisir dans la liste",
  autreLabel = "Autre (à préciser)",
  autrePlaceholder = "Saisir le nom",
  rechercheLabel = "Rechercher…",
  recherche = true,
  required = false,
  invalid = false,
  maxLength = 255,
  className,
}: {
  id?: string;
  /** Name of the field, read out with the current choice. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  groupes: GroupeReferentiel[];
  placeholder?: string;
  autreLabel?: string;
  autrePlaceholder?: string;
  rechercheLabel?: string;
  /** Search box above the list; off for short lists. */
  recherche?: boolean;
  required?: boolean;
  invalid?: boolean;
  maxLength?: number;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const option = trouverOption(groupes, value);
  const [autre, setAutre] = useState(() => value.trim() !== "" && !option);
  const autreInput = useRef<HTMLInputElement>(null);
  const versAutre = useRef(false);

  // A value set from outside (form reset, another record) that the list
  // does not know is shown as « Autre ».
  const [vu, setVu] = useState(value);
  if (vu !== value) {
    setVu(value);
    if (value.trim() !== "" && !trouverOption(groupes, value)) setAutre(true);
  }

  const affiche = autre ? autreLabel : option ? (option.label ?? option.value) : "";

  const choisir = (next: string) => {
    if (next === AUTRE) {
      versAutre.current = true;
      // What was typed in the search box is kept as a start.
      onChange(search.trim() || (autre ? value : ""));
      setAutre(true);
    } else if (next === AUCUN) {
      onChange("");
      setAutre(false);
    } else {
      onChange(next);
      setAutre(false);
    }
    setOpen(false);
    setSearch("");
  };

  return (
    <div className={cn("relative space-y-2", className)}>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setSearch("");
        }}
        modal
      >
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-haspopup="listbox"
            aria-label={`${label} : ${affiche || "aucun choix"}`}
            aria-invalid={invalid || undefined}
            title={affiche || undefined}
            className={cn(inputClass, "flex items-center gap-2 text-left")}
          >
            <span
              dir="auto"
              className={cn("min-w-0 flex-1 truncate", !affiche && "text-[var(--subtle-ink)]")}
            >
              {affiche || placeholder}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          collisionPadding={12}
          className="min-w-[min(20rem,calc(100vw-2rem))] max-w-[calc(100vw-2rem)] p-0"
          style={{ width: "var(--radix-popover-trigger-width)" }}
          onCloseAutoFocus={(event) => {
            if (!versAutre.current) return;
            versAutre.current = false;
            event.preventDefault();
            autreInput.current?.focus();
          }}
        >
          <Command
            filter={(itemValue, query, keywords) =>
              itemValue === AUTRE || correspond(query, [itemValue, ...(keywords ?? [])]) ? 1 : 0
            }
          >
            {recherche ? (
              <CommandInput value={search} onValueChange={setSearch} placeholder={rechercheLabel} />
            ) : null}
            <CommandList
              style={{
                // Never taller than the room left on screen, search box included.
                maxHeight: recherche
                  ? "min(340px, calc(var(--radix-popover-content-available-height) - 2.5rem))"
                  : "min(340px, var(--radix-popover-content-available-height))",
              }}
            >
              <CommandEmpty className="px-3 py-4 text-sm text-muted-foreground">
                Rien dans la liste. Choisissez « {autreLabel} » pour saisir le nom.
              </CommandEmpty>
              {groupes.map((groupe, index) => (
                <CommandGroup key={groupe.titre ?? index} heading={groupe.titre}>
                  {groupe.options.map((item) => {
                    const selected = !autre && option === item;
                    return (
                      <CommandItem
                        key={item.value}
                        value={item.value}
                        keywords={[item.label, item.detail, ...(item.alias ?? [])].filter(
                          (k): k is string => Boolean(k),
                        )}
                        onSelect={choisir}
                        className="items-start gap-2 py-2"
                      >
                        <Check
                          className={cn("mt-0.5 size-4 shrink-0", selected ? "opacity-100" : "opacity-0")}
                          aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1">
                          <span dir="auto" className="block leading-snug">
                            {item.label ?? item.value}
                          </span>
                          {item.detail ? (
                            <span className="block text-xs text-muted-foreground">{item.detail}</span>
                          ) : null}
                        </span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              ))}
              <CommandSeparator alwaysRender />
              <CommandGroup forceMount>
                <CommandItem value={AUTRE} forceMount onSelect={choisir} className="gap-2 py-2 font-medium">
                  <PenLine className="size-4 shrink-0" aria-hidden="true" />
                  {search.trim() ? `${autreLabel} : « ${search.trim()} »` : autreLabel}
                </CommandItem>
                {!required && (value || autre) ? (
                  <CommandItem value={AUCUN} forceMount onSelect={choisir} className="gap-2 py-2 text-muted-foreground">
                    <X className="size-4 shrink-0" aria-hidden="true" />
                    Effacer le choix
                  </CommandItem>
                ) : null}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {autre ? (
        <input
          ref={autreInput}
          className={inputClass}
          value={value}
          maxLength={maxLength}
          required={required}
          placeholder={autrePlaceholder}
          aria-label={`${label} (autre, à préciser)`}
          aria-invalid={invalid || undefined}
          dir="auto"
          onChange={(event) => onChange(event.target.value)}
        />
      ) : required ? (
        // Lets the browser stop the form while nothing is chosen.
        <input
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute h-px w-px opacity-0"
          required
          value={value}
          onChange={() => undefined}
          onFocus={() => setOpen(true)}
        />
      ) : null}
    </div>
  );
}
