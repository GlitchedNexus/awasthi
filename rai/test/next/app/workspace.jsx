"use client";
import { useState } from "react";
import { AppSwitcher, Button, FilterBar, MenuItem, UserMenu } from "@glitchednexus/rai";
export default function Workspace() {
  const [ready, setReady] = useState(false);
  const [app, setApp] = useState("studio");
  const [query, setQuery] = useState("");
  return (
    <>
      <Button onClick={() => setReady(true)}>{ready ? "Ready" : "Continue"}</Button>
      <AppSwitcher
        value={app}
        onValueChange={setApp}
        apps={[
          { id: "studio", label: "Studio" },
          { id: "library", label: "Library" },
        ]}
      />
      <UserMenu name="Mira Chen">
        <MenuItem>Preferences</MenuItem>
      </UserMenu>
      <FilterBar label="Find projects" query={query} onQueryChange={setQuery} />
    </>
  );
}
