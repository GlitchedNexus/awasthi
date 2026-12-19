import type { Meta, StoryObj } from "@storybook/react-vite";
import { AccordionRoot, AccordionItem, AccordionTrigger, AccordionPanel } from "../../index";
const meta = {
  component: AccordionRoot,
  args: {
    children: (
      <>
        <AccordionItem value="members">
          <AccordionTrigger>Who can join?</AccordionTrigger>
          <AccordionPanel>Invite people from Team settings.</AccordionPanel>
        </AccordionItem>
        <AccordionItem value="roles">
          <AccordionTrigger>Who can change roles?</AccordionTrigger>
          <AccordionPanel>Administrators can update roles.</AccordionPanel>
        </AccordionItem>
      </>
    ),
  },
} satisfies Meta<typeof AccordionRoot>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Multiple: StoryObj<typeof meta> = {
  args: { multiple: true, defaultValue: ["members", "roles"] },
};
export const Disabled: StoryObj<typeof meta> = { args: { disabled: true } };
