import { Autocomplete } from "@base-ui/react/autocomplete";
import { useEffect, useRef, useState } from "react";
import { Button, type ButtonProps } from "../button/button";
import {
  DialogClose,
  DialogContent,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from "../dialog/dialog";

export type CommandMenuItem = {
  id: string;
  label: string;
  disabled?: boolean;
  onSelect: () => void;
};

export type CommandMenuProps = {
  commands: readonly CommandMenuItem[];
  label?: string;
  shortcut?: boolean;
  ref?: ButtonProps["ref"];
};

export function CommandMenu({
  commands,
  label = "Commands",
  shortcut = true,
  ref,
}: CommandMenuProps) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!shortcut) return;
    function handleShortcut(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.shiftKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== "k"
      )
        return;
      event.preventDefault();
      if (!event.repeat) setOpen((current) => !current);
    }
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, [shortcut]);

  return (
    <DialogRoot open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button ref={ref} size="sm" variant="secondary" />}
        aria-keyshortcuts={shortcut ? "Meta+k Control+k" : undefined}
      >
        {label}
        {shortcut && (
          <kbd aria-hidden="true" className="zai-metadata">
            ⌘/Ctrl K
          </kbd>
        )}
      </DialogTrigger>
      <DialogContent className="zai-command-menu" initialFocus={input}>
        <div className="zai-command-header">
          <DialogTitle>{label}</DialogTitle>
          <DialogClose render={<Button size="sm" variant="secondary" />}>Close</DialogClose>
        </div>
        <Autocomplete.Root
          inline
          open
          items={commands}
          itemToStringValue={(item) => item.label}
          autoHighlight="always"
          keepHighlight
        >
          <Autocomplete.Input
            ref={input}
            className="zai-input"
            aria-label="Search commands"
            placeholder="Search commands…"
          />
          <Autocomplete.Empty className="zai-command-empty">
            No matching commands
          </Autocomplete.Empty>
          <Autocomplete.List className="zai-command-list" aria-label={label}>
            {(item: CommandMenuItem) => (
              <Autocomplete.Item
                className="zai-command-item"
                key={item.id}
                value={item}
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
              >
                {item.label}
              </Autocomplete.Item>
            )}
          </Autocomplete.List>
        </Autocomplete.Root>
      </DialogContent>
    </DialogRoot>
  );
}
