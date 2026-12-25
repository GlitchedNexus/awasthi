import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps } from "react";
import { Text } from "../../index";

const meta = {
  id: "components-text",
  title: "Foundations/Text",
  component: Text,
  args: { children: "Your changes are saved automatically." },
  argTypes: {
    children: { control: "text" },
    variant: {
      control: "select",
      options: ["display", "heading", "body", "label", "caption", "code"],
    },
    size: { control: "select", options: ["xs", "sm", "md", "lg", "display"] },
    weight: { control: "select", options: ["light", "regular", "medium"] },
    font: { control: "select", options: ["body", "mono"] },
    tone: {
      control: "select",
      options: ["default", "muted", "info", "success", "warning", "danger", "inherit"],
    },
  },
} satisfies Meta<typeof Text>;
export default meta;

type Sample = {
  label: string;
  props: Pick<
    ComponentProps<typeof Text>,
    "as" | "variant" | "size" | "weight" | "font" | "tone" | "children"
  >;
};

function Specimens({ samples }: { samples: Sample[] }) {
  return (
    <dl className="rai-text-specimens">
      {samples.map(({ label, props: { children, ...props } }) => (
        <div key={label}>
          <dt>
            <Text variant="label">{label}</Text>
            <Text as="code" variant="code" tone="muted">
              {Object.entries(props)
                .filter(([, value]) => value != null)
                .map(([name, value]) => `${name}="${value}"`)
                .join(" ") || "<Text>"}
            </Text>
          </dt>
          <dd>
            <Text {...props}>{children}</Text>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export const Default: StoryObj<typeof meta> = {
  render: (args) => <Specimens samples={[{ label: "Preview", props: args }]} />,
};

export const Presets: StoryObj<typeof meta> = {
  parameters: { controls: { disable: true } },
  render: () => (
    <Specimens
      samples={[
        { label: "Display", props: { as: "h1", variant: "display", children: "Workspace" } },
        { label: "Heading", props: { as: "h2", variant: "heading", children: "Project access" } },
        {
          label: "Body",
          props: {
            as: "p",
            variant: "body",
            children: "Only members of your team can see this project.",
          },
        },
        { label: "Label", props: { variant: "label", children: "Project identifier" } },
        {
          label: "Caption",
          props: { as: "p", variant: "caption", children: "Last edited yesterday" },
        },
        { label: "Code", props: { as: "code", variant: "code", children: "PRJ-042" } },
      ]}
    />
  ),
};
export const Overrides: StoryObj<typeof meta> = {
  parameters: { controls: { disable: true } },
  render: () => (
    <Specimens
      samples={[
        {
          label: "Compact heading",
          props: { as: "h2", variant: "heading", size: "md", children: "Deployment" },
        },
        {
          label: "Monospace body",
          props: { font: "mono", size: "sm", weight: "regular", children: "build-1024" },
        },
        {
          label: "Status caption",
          props: {
            variant: "caption",
            tone: "success",
            weight: "medium",
            children: "Checks passed",
          },
        },
      ]}
    />
  ),
};
