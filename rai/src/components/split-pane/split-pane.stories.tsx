import type { Meta, StoryObj } from "@storybook/react-vite";
import { SplitPane, Card } from "../../index";
const meta = {
  id: "components-split-pane",
  title: "Layout/Split Pane",
  component: SplitPane,
  args: {
    label: "Files",
    primary: <Card>Files</Card>,
    secondary: <Card variant="filled">File preview</Card>,
  },
} satisfies Meta<typeof SplitPane>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const RightToLeft: StoryObj<typeof meta> = { args: { dir: "rtl", defaultSize: 35 } };
