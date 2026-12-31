import type { Meta, StoryObj } from "@storybook/react-vite";
import { Authentication, Membership } from "./membership";
import { exampleSource } from "../../stories/example-source";
import { default as source } from "./membership.tsx?raw";
import { default as layout } from "../template.css?raw";

const meta = {
  title: "Templates/Membership",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
export const SignIn: StoryObj = {
  render: () => <Authentication />,
  parameters: exampleSource({ source, render: "<Authentication />", styles: [layout] }),
};
export const AccountSettings: StoryObj = {
  render: () => <Membership />,
  parameters: exampleSource({ source, render: "<Membership />", styles: [layout] }),
};
export const TeamManagement: StoryObj = {
  render: () => <Membership start="team" />,
  parameters: exampleSource({ source, render: '<Membership start="team" />', styles: [layout] }),
};
