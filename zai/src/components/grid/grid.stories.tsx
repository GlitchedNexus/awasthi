import type { Meta, StoryObj } from "@storybook/react-vite";
import { Grid, Card } from "../../index";
const meta = {
  id: "components-grid",
  title: "Layout/Grid",
  component: Grid,
  args: {
    children: ["Identity", "Typography", "Photography", "Motion"].map((name) => (
      <Card key={name}>{name}</Card>
    )),
  },
} satisfies Meta<typeof Grid>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Compact: StoryObj<typeof meta> = { args: { gap: 2, minWidth: "10rem" } };
