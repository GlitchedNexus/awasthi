import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card, Grid, Stack, Button, FieldRoot, FieldLabel, Input } from "../../index";

function Density() {
  return (
    <main>
      <Stack gap={6}>
        <h1 className="rai-display">Interface density</h1>
        <Grid>
          {(["compact", "default", "comfortable"] as const).map((density, i) => (
            <div key={density} data-rai-density={density}>
              <Card variant={i === 0 ? "filled" : i === 1 ? "outlined" : "raised"}>
                <Stack>
                  <strong>{density.toUpperCase()}</strong>
                  <span className="rai-metadata">
                    {[32, 40, 48][i]} PX CONTROL / {[12, 16, 24][i]} PX PADDING
                  </span>
                  <FieldRoot>
                    <FieldLabel>Collection</FieldLabel>
                    <Input defaultValue="Brand library" />
                  </FieldRoot>
                  <Button
                    variant="secondary"
                    onClick={(event) =>
                      event.currentTarget.closest(".rai-card")?.querySelector("input")?.focus()
                    }
                  >
                    Edit name
                  </Button>
                </Stack>
              </Card>
            </div>
          ))}
        </Grid>
        <span className="rai-description">
          Set data-rai-density on a section to change control height and card padding. Explicit
          small and large buttons keep their sizes.
        </span>
      </Stack>
    </main>
  );
}
const meta = {
  title: "Foundations/Density",
  component: Density,
  tags: ["!autodocs"],
} satisfies Meta<typeof Density>;
export default meta;
export const Comparison: StoryObj<typeof meta> = {};
