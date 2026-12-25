import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Grid,
  Card,
  Stack,
  PageHeader,
  ScatterChart,
  Histogram,
  WaterfallChart,
  DonutChart,
} from "../../index";
import { builds, queueChanges, requestsByRegion } from "../../components/chart/story-data";

function Engineering() {
  return (
    <Stack gap={6}>
      <PageHeader title="Engineering" description="Release activity · Last 30 days" />
      <Grid minWidth="27rem">
        <Card>
          <ScatterChart
            headingLevel={2}
            title="Build duration by change size"
            data={builds}
            category={(r) => r.name}
            x={(r) => r.files}
            y={(r) => r.seconds}
            xLabel="Files changed"
            yLabel="Duration (s)"
            categoryLabel="Build"
          />
        </Card>
        <Card>
          <Histogram
            headingLevel={2}
            title="Build duration"
            description="Seconds per build"
            countLabel="Builds"
            data={builds.map((r) => r.seconds)}
            bins={8}
          />
        </Card>
        <Card>
          <DonutChart
            headingLevel={2}
            title="Requests by region"
            data={requestsByRegion}
            category={(r) => r.region}
            value={(r) => r.requests}
            valueLabel="Requests"
            categoryLabel="Region"
          />
        </Card>
        <Card>
          <WaterfallChart
            headingLevel={2}
            title="Issue backlog"
            initial={46}
            data={queueChanges}
            category={(r) => r.step}
            change={(r) => r.change}
          />
        </Card>
      </Grid>
    </Stack>
  );
}
export default {
  title: "Patterns/Analytics",
  component: Engineering,
  parameters: { layout: "padded" },
} satisfies Meta<typeof Engineering>;
export const Overview: StoryObj<typeof Engineering> = {};
