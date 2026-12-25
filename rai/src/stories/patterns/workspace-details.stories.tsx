import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import {
  AccordionRoot,
  AccordionItem,
  AccordionTrigger,
  AccordionPanel,
  Avatar,
  AvatarGroup,
  Banner,
  DescriptionList,
  Kbd,
  CodeBlock,
  Container,
  Stack,
  PageHeader,
} from "../../index";

function WorkspaceDetails() {
  const [show, setShow] = useState(true);
  return (
    <Container>
      <Stack gap={6}>
        <PageHeader
          title="Atlas"
          description="Workspace details"
          actions={<Avatar name="Atlas" size="lg" />}
        />
        {show && (
          <Banner onDismiss={() => setShow(false)}>Invitations expire after seven days.</Banner>
        )}
        <DescriptionList
          items={[
            { term: "Owner", description: "Mira Chen" },
            {
              term: "Contributors",
              description: (
                <AvatarGroup
                  aria-label="Contributors"
                  members={["Sam Lee", "Nico Patel", "Taylor Wong", "Ari Park"].map((name) => ({
                    id: name,
                    name,
                  }))}
                  limit={3}
                />
              ),
            },
            { term: "Visibility", description: "Team only" },
          ]}
        />
        <AccordionRoot defaultValue={["config"]}>
          <AccordionItem value="config">
            <AccordionTrigger headingLevel={2}>Configuration</AccordionTrigger>
            <AccordionPanel>
              <CodeBlock
                language="json"
                label="workspace.json"
                code={JSON.stringify({ name: "atlas", public: false, members: 5 }, null, 2)}
              />
            </AccordionPanel>
          </AccordionItem>
          <AccordionItem value="keys">
            <AccordionTrigger headingLevel={2}>Keyboard shortcuts</AccordionTrigger>
            <AccordionPanel>
              Open commands with <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>.
            </AccordionPanel>
          </AccordionItem>
        </AccordionRoot>
      </Stack>
    </Container>
  );
}
export default { title: "Patterns/Workspace details", component: WorkspaceDetails } satisfies Meta<
  typeof WorkspaceDetails
>;
export const Overview: StoryObj<typeof WorkspaceDetails> = {};
