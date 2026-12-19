import type { Meta, StoryObj } from "@storybook/react-vite";
import { BaseLayout } from "./base-layout";

const meta = {
  id: "components-base-layout",
  title: "Layout/Base Layout",
  component: BaseLayout,
  parameters: { layout: "fullscreen" },
  tags: ["!autodocs"],
  args: {
    header: <strong>RAI</strong>,
    pageLayout: (
      <div className="shell-example">
        <h1>Workspace</h1>
        <p className="rai-description">Choose a project to view its activity.</p>
      </div>
    ),
  },
} satisfies Meta<typeof BaseLayout>;
export default meta;
export const Standalone: StoryObj<typeof meta> = {};
