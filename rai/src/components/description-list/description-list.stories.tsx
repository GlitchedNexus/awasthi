import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar, AvatarGroup, DescriptionList, Kbd, Logo, Stack, Text } from "../../index";
const meta = {
  component: DescriptionList,
  args: {
    items: [
      { term: "Workspace", description: "Design studio" },
      { term: "Owner", description: "Alex Morgan" },
      { term: "Region", description: "Toronto" },
    ],
  },
} satisfies Meta<typeof DescriptionList>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Stacked: StoryObj<typeof meta> = { args: { stacked: true } };

export const Workspace: StoryObj<typeof meta> = {
  render: () => (
    <Stack style={{ maxWidth: "36rem" }} gap={4}>
      <Stack direction="row" align="center">
        <Logo size={28} />
        <Text as="h2" variant="heading">
          Rai studio
        </Text>
      </Stack>
      <DescriptionList
        items={[
          {
            term: "Owner",
            description: (
              <Stack direction="row" align="center" gap={2}>
                <Avatar name="Mira Chen" aria-hidden="true" size="sm" />
                <Text size="sm">Mira Chen</Text>
              </Stack>
            ),
          },
          {
            term: "Contributors",
            description: (
              <AvatarGroup
                aria-label="Contributors"
                limit={3}
                members={[
                  { id: "sam", name: "Sam Lee" },
                  { id: "nico", name: "Nico Patel" },
                  { id: "ari", name: "Ari Park" },
                  { id: "alex", name: "Alex Morgan" },
                  { id: "taylor", name: "Taylor Wong" },
                ]}
              />
            ),
          },
          {
            term: "Project ID",
            description: (
              <Text as="code" variant="code">
                rai-studio/identity-guidelines/2026-archive
              </Text>
            ),
          },
          {
            term: "Open search",
            description: (
              <>
                <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>
              </>
            ),
          },
        ]}
      />
    </Stack>
  ),
};
