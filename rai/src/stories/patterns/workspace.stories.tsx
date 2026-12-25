import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Card,
  Container,
  PageHeader,
  Sidebar,
  SplitPane,
  Stack,
  Toolbar,
  ToolbarButton,
} from "../../index";

const assets = [
  {
    name: "Identity",
    id: "RAI-01",
    detail:
      "Keep clear space around the wordmark. Use the monochrome version on neutral backgrounds.",
  },
  {
    name: "Type",
    id: "RAI-02",
    detail:
      "Use Geist for headings and body copy. Reserve Geist Mono for identifiers, counts and timestamps.",
  },
  {
    name: "Motion",
    id: "RAI-03",
    detail:
      "Use a short colour transition for hover feedback. Skip panel movement when reduced motion is enabled.",
  },
] as const;

function Workspace() {
  const [asset, setAsset] = useState<(typeof assets)[number]>(assets[0]);
  const [preview, setPreview] = useState(true);
  const [size, setSize] = useState(36);
  const list = (
    <Sidebar aria-label="Guidelines">
      {assets.map((item) => (
        <button
          type="button"
          key={item.id}
          aria-current={item === asset ? "page" : undefined}
          onClick={() => {
            setAsset(item);
            setPreview(true);
          }}
        >
          {item.name}
        </button>
      ))}
    </Sidebar>
  );
  return (
    <main>
      <Container>
        <Stack gap={6}>
          <PageHeader
            title="Brand library"
            description="Select a guideline to review its usage."
            actions={
              <Toolbar aria-label="Library view">
                <ToolbarButton aria-pressed={preview} onClick={() => setPreview(!preview)}>
                  Preview
                </ToolbarButton>
                <ToolbarButton disabled={!preview || size === 36} onClick={() => setSize(36)}>
                  Reset width
                </ToolbarButton>
              </Toolbar>
            }
          />
          {preview ? (
            <SplitPane
              label="Guidelines"
              size={size}
              onSizeChange={setSize}
              primary={list}
              secondary={
                <Card variant="filled">
                  <Stack>
                    <span className="rai-metadata">{asset.id}</span>
                    <strong>{asset.name}</strong>
                    <span>{asset.detail}</span>
                  </Stack>
                </Card>
              }
            />
          ) : (
            list
          )}
        </Stack>
      </Container>
    </main>
  );
}
const meta = {
  title: "Patterns/Workspace",
  component: Workspace,
  tags: ["!autodocs"],
} satisfies Meta<typeof Workspace>;
export default meta;
export const Library: StoryObj<typeof meta> = {};
