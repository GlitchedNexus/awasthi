import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Button,
  Container,
  Card,
  Grid,
  PageHeader,
  Stack,
  NumberInput,
  Slider,
  ToggleGroup,
  ToggleGroupItem,
  FieldRoot,
  FieldLabel,
} from "../../index";

const families = ["Sans", "Mono"] as const;
function Settings() {
  const [size, setSize] = useState<number | null>(24);
  const [leading, setLeading] = useState(1.5);
  const [family, setFamily] = useState<(typeof families)[number]>("Sans");
  return (
    <main>
      <Container>
        <Stack gap={6}>
          <PageHeader
            title="Type settings"
            description="Preview changes to the reading view."
            actions={
              <Button
                variant="secondary"
                onClick={() => {
                  setSize(24);
                  setLeading(1.5);
                  setFamily("Sans");
                }}
              >
                Reset defaults
              </Button>
            }
          />
          <Grid minWidth="18rem" gap={6}>
            <Stack gap={4}>
              <Stack align="start" gap={2}>
                <span className="rai-field-label">Typeface</span>
                <ToggleGroup
                  aria-label="Typeface"
                  value={[family]}
                  onValueChange={([next]) => {
                    if (next) setFamily(next);
                  }}
                >
                  {families.map((name) => (
                    <ToggleGroupItem key={name} value={name}>
                      {name}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Stack>
              <FieldRoot>
                <FieldLabel>Font size (px)</FieldLabel>
                <NumberInput
                  min={12}
                  max={48}
                  value={size}
                  onValueChange={setSize}
                  onBlur={() => {
                    if (size === null) setSize(24);
                  }}
                />
              </FieldRoot>
              <Slider
                label="Line height"
                min={1}
                max={2}
                step={0.1}
                value={leading}
                onValueChange={setLeading}
              />
            </Stack>
            <Card variant="filled">
              <Stack gap={4}>
                <span className="rai-metadata">
                  PREVIEW / {family} / {size ?? 24} PX
                </span>
                <div
                  style={{
                    fontFamily: family === "Mono" ? "var(--rai-font-mono)" : "var(--rai-font-body)",
                    fontSize: size ?? 24,
                    lineHeight: leading,
                  }}
                >
                  The first train leaves Union Station at 06:45. Follow the blue signs to platform
                  12.
                </div>
              </Stack>
            </Card>
          </Grid>
        </Stack>
      </Container>
    </main>
  );
}
const meta = {
  title: "Patterns/Settings",
  component: Settings,
  tags: ["!autodocs"],
} satisfies Meta<typeof Settings>;
export default meta;
export const Typography: StoryObj<typeof meta> = {};
