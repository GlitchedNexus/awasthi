import type { Meta, StoryObj } from "@storybook/react-vite";
import { Sidebar } from "../../index";
import { useState } from "react";
const meta = {
  id: "components-sidebar",
  title: "Layout/Sidebar",
  component: Sidebar,
  args: {
    "aria-label": "Workspace",
    children: (
      <>
        <a href="#projects" aria-current="page">
          Projects
        </a>
        <a href="#team">Team</a>
      </>
    ),
  },
} satisfies Meta<typeof Sidebar>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
function Views() {
  const [view, setView] = useState("Files");
  return (
    <Sidebar aria-label="Library">
      {["Files", "Shared", "Archive"].map((name) => (
        <button
          key={name}
          type="button"
          aria-current={view === name ? "page" : undefined}
          onClick={() => setView(name)}
        >
          {name}
        </button>
      ))}
    </Sidebar>
  );
}
export const Buttons: StoryObj<typeof meta> = { render: () => <Views /> };
