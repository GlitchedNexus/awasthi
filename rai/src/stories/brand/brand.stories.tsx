import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArrowRightIcon, LayersIcon, FileImageIcon, CheckIcon } from "lucide-react";
import {
  Logo,
  Card,
  Stack,
  Grid,
  Separator,
  Icon,
  Badge,
  Button,
  SheetRoot,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetClose,
  FieldRoot,
  FieldLabel,
  DatePicker,
  FileUpload,
} from "../../index";

function Brand() {
  return (
    <main className="rai-guide rai-brand">
      <header>
        <h1>Rai</h1>
        <span>Brand foundations</span>
      </header>
      <section>
        <h2>Identity</h2>
        <Stack gap={4}>
          <Stack direction="row" align="center" gap={6} wrap>
            {["text", "ultramarine", "berry", "jade"].map((color) => (
              <Logo
                key={color}
                size={color === "text" ? 96 : 40}
                style={{ color: `var(--rai-color-${color})` }}
              />
            ))}
          </Stack>
          <div>
            Lattice is Rai’s mark. Its interwoven bars follow the 4px grid. Use the neutral mark in
            working areas and reserve ultramarine, berry and jade for expressive applications.
          </div>
          <div>
            Keep one bar width of clear space around Lattice. Use the icon at 16px or larger.
          </div>
          <Stack direction="row" gap={4} wrap>
            {[
              ["Logo", new URL("../../brand/rai.svg", import.meta.url).href],
              ["Favicon", new URL("../../brand/favicon.svg", import.meta.url).href],
              ["App icon", new URL("../../brand/app-icon.svg", import.meta.url).href],
              ["Pattern tile", new URL("../../brand/pattern.svg", import.meta.url).href],
            ].map(([name, href]) => (
              <a
                key={name}
                href={href}
                download={`rai-${name?.toLowerCase().replace(" ", "-")}.svg`}
                style={{ color: "inherit" }}
              >
                {name}
              </a>
            ))}
          </Stack>
          <div className="rai-brand-banner">
            <span className="rai-display">Rai</span>
            {(["berry", "ultramarine", "jade"] as const).map((name) => (
              <div key={name} style={{ backgroundColor: `var(--rai-color-${name})` }} />
            ))}
          </div>
          <div>Set the Rai name in uppercase Geist Medium. Give it clear space on every side.</div>
        </Stack>
      </section>
      <section>
        <h2>Type and voice</h2>
        <Grid minWidth="15rem">
          <Stack gap={2}>
            <span className="rai-metadata">01 / DISPLAY</span>
            <span className="rai-display">Asset library</span>
          </Stack>
          <Stack gap={2}>
            <span className="rai-metadata">02 / INSTRUCTIONS</span>
            <span>Choose a PNG or JPEG under 5 MB.</span>
            <span className="rai-description">Name the action and the constraint.</span>
          </Stack>
          <Stack gap={2}>
            <span className="rai-metadata">03 / RECOVERY</span>
            <span>The image exceeds 5 MB. Choose a smaller file.</span>
            <span className="rai-description">Explain what happened and how to fix it.</span>
          </Stack>
        </Grid>
      </section>
      <section>
        <h2>Spacing</h2>
        <Grid minWidth="9rem">
          {[1, 2, 3, 4].map((step, i) => (
            <Stack key={step} gap={2}>
              <span className="rai-metadata">{step * 4} PX</span>
              <div
                style={{
                  background: "var(--rai-color-action)",
                  width: `calc(var(--rai-space) * ${step})`,
                  height: "2rem",
                }}
              />
              {["Icon and label", "Related controls", "Stacked fields", "Panel padding"][i]}
            </Stack>
          ))}
        </Grid>
      </section>
      <section>
        <h2>Icons and motion</h2>
        <Stack>
          <Stack direction="row" align="center">
            <Icon icon={LayersIcon} />
            <Icon icon={FileImageIcon} />
            <Icon icon={CheckIcon} />
            <Icon icon={ArrowRightIcon} directional />
          </Stack>
          <span>
            Pair thin Lucide icons with short labels. Mirror directional arrows in right-to-left
            layouts. Use 120 ms for colour changes and 240 ms for panels. Respect reduced motion.
          </span>
        </Stack>
      </section>
      <section>
        <h2>In practice</h2>
        <Card>
          <Stack gap={4}>
            <Stack direction="row" wrap align="center">
              <Icon icon={FileImageIcon} />
              <strong>Campaign artwork</strong>
              <Badge icon={CheckIcon} tone="success">
                Approved
              </Badge>
            </Stack>
            <Separator />
            <Stack direction="row" align="center" wrap>
              <span className="rai-metadata">ART-042 / PNG / 2.4 MB</span>
              <SheetRoot>
                <SheetTrigger render={<Button variant="secondary" size="sm" />}>
                  Review release
                </SheetTrigger>
                <SheetContent>
                  <SheetTitle>Campaign artwork</SheetTitle>
                  <SheetDescription>Review the publication date and cover image.</SheetDescription>
                  <FieldRoot>
                    <FieldLabel>Publication date</FieldLabel>
                    <DatePicker defaultValue="2026-10-01" />
                  </FieldRoot>
                  <Stack gap={2}>
                    <label htmlFor="brand-cover">Cover image</label>
                    <FileUpload id="brand-cover" accept="image/png,image/jpeg" />
                  </Stack>
                  <SheetClose render={<Button />}>Close</SheetClose>
                </SheetContent>
              </SheetRoot>
            </Stack>
          </Stack>
        </Card>
      </section>
    </main>
  );
}
const meta = {
  id: "foundations-brand",
  title: "Brand/Identity",
  component: Brand,
  parameters: { layout: "fullscreen" },
  tags: ["!autodocs"],
} satisfies Meta<typeof Brand>;
export default meta;
export const Overview: StoryObj<typeof meta> = {};
