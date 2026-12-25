import {
  DonutChart,
  Histogram,
  ScatterChart,
  WaterfallChart,
  AppSwitcher,
  UserMenu,
  Logo,
  FilterBar,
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
  Calendar,
  DateRangePicker,
  ContextMenuRoot,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
  MultiSelect,
  Stepper,
  PasswordInput,
  PinInput,
  FieldRoot,
  FieldLabel,
  NumberInput,
  SearchInput,
  Slider,
  ToggleGroup,
  ToggleGroupItem,
  Badge,
  Button,
  CopyButton,
  Progress,
  Tooltip,
  ToastProvider,
  useToastManager,
  CommandMenu,
  DataTable,
  EmptyState,
  PageHeader,
  Radio,
  RadioGroup,
  Switch,
  Textarea,
  ConfirmDialog,
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
  Pagination,
  BarChart,
  StatTile,
  Text,
  TreeList,
  type ButtonProps,
  type ChartSeries,
  type DataTableColumn,
  type CommandMenuItem,
} from "@glitchednexus/rai";
import { CheckIcon } from "lucide-react";
import "@glitchednexus/rai/fonts.css";
import "@glitchednexus/rai/core.css";
import "@glitchednexus/rai/forms.css";
import "@glitchednexus/rai/layout.css";
import "@glitchednexus/rai/overlays.css";
import "@glitchednexus/rai/charts.css";
import "@glitchednexus/rai/advanced.css";
import { createRoot } from "react-dom/client";

const button: ButtonProps = { variant: "secondary", children: "Continue" };
const columns: DataTableColumn<string>[] = [
  { id: "name", header: "Project", cell: (name) => <Badge>{name}</Badge> },
];
const commands: CommandMenuItem[] = [
  { id: "continue", label: "Continue", onSelect: () => root?.focus() },
];
const series: ChartSeries<{ week: string; count: number }>[] = [
  { id: "count", label: "Deployments", value: (row) => row.count, color: 2 },
];
const root = document.getElementById("root");

type Section = { id: string; name: string; children?: Section[] };
const sections: Section[] = [
  { id: "settings", name: "Settings", children: [{ id: "billing", name: "Billing" }] },
];

function Report() {
  const { add } = useToastManager();
  return (
    <>
      <Progress label="Report" value={100} />
      <Tooltip content="Copy the report ID">
        <CopyButton text="PRJ-042" />
      </Tooltip>
      <Button onClick={() => add({ title: "Saved" })}>Save</Button>
    </>
  );
}

if (root) {
  createRoot(root).render(
    <main>
      <DonutChart title="Storage" data={[3, 7]} category={String} value={(n) => n} />
      <ScatterChart
        title="Runs"
        data={[{ x: 2, y: 3 }]}
        category={() => "A"}
        x={(r) => r.x}
        y={(r) => r.y}
        xLabel="Size"
        yLabel="Time"
      />
      <Histogram title="Times" data={[1, 2, 3]} />
      <WaterfallChart title="Issues" data={[4, -1]} category={String} change={(n) => n} />
      <Logo label="Rai" />
      <UserMenu name="Sam">
        <MenuItem>Account</MenuItem>
      </UserMenu>
      <AppSwitcher
        apps={[{ id: "studio", label: "Studio" }]}
        value="studio"
        onValueChange={() => {}}
      />
      <FilterBar label="Find" query="" onQueryChange={() => {}} />

      <Banner>Workspace ready</Banner>
      <Avatar name="Sam Lee" />
      <AvatarGroup members={[{ id: "alex", name: "Alex Chen" }]} />
      <DescriptionList items={[{ term: "Shortcut", description: <Kbd>K</Kbd> }]} />
      <AccordionRoot>
        <AccordionItem value="config">
          <AccordionTrigger>Configuration</AccordionTrigger>
          <AccordionPanel>
            <CodeBlock label="Config" language="json" code="{}" />
          </AccordionPanel>
        </AccordionItem>
      </AccordionRoot>
      <Calendar mode="single" />
      <DateRangePicker label="Dates" />
      <ContextMenuRoot>
        <ContextMenuTrigger>Project</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem>Pin</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenuRoot>
      <Stepper steps={["Profile", "Confirm"]} current={1} />
      <MultiSelect
        triggerProps={{ "aria-label": "Channels" }}
        options={[{ label: "Web", value: "web" }]}
      />
      <PasswordInput aria-label="Password" />
      <FieldRoot>
        <FieldLabel>Code</FieldLabel>
        <PinInput />
      </FieldRoot>
      <SearchInput aria-label="Find assets" />
      <NumberInput aria-label="Copies" min={1} defaultValue={1} />
      <Slider
        label="Width"
        defaultValue={[10, 90]}
        onValueChange={(values) => values.map(Math.round)}
      />
      <ToggleGroup aria-label="File types" multiple>
        <ToggleGroupItem value="image">Images</ToggleGroupItem>
      </ToggleGroup>
      <PageHeader title="Workspace" actions={<CommandMenu commands={commands} />} />
      <DataTable
        caption="Projects"
        rows={["Atlas"]}
        columns={columns}
        getRowId={(name) => name}
        empty={<EmptyState title="No projects" />}
      />
      <Textarea aria-label="Summary" rows={4} />
      <Switch aria-label="Sync" />
      <RadioGroup aria-label="Visibility" defaultValue="private">
        <Radio value="private" aria-label="Private" />
        <Radio value="team" aria-label="Team" />
      </RadioGroup>
      <ToastProvider>
        <Report />
      </ToastProvider>
      <Button {...button} />
      <Badge tone="success" icon={CheckIcon}>
        Approved
      </Badge>
      <MenuRoot>
        <MenuTrigger render={<Button variant="secondary" />}>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem tone="danger">Suspend</MenuItem>
        </MenuContent>
      </MenuRoot>
      <ConfirmDialog
        trigger={<Button variant="danger">Reject</Button>}
        title="Reject Atlas?"
        confirmLabel="Reject application"
        onConfirm={() => Promise.resolve()}
      />
      <Pagination page={1} pageCount={3} onPageChange={() => {}} />
      <StatTile label="Deployments" value={1284} delta={{ value: 0.12, label: "vs last week" }} />
      <BarChart
        title="Deployments"
        data={[{ week: "Week 1", count: 4 }]}
        category={(row) => row.week}
        series={series}
      />
      <Text as="time" dateTime="2026-01-01" variant="code" tone="muted">
        Jan 1
      </Text>
      <TreeList
        aria-label="Sections"
        items={sections}
        getItemId={(section) => section.id}
        getItemLabel={(section) => section.name}
        getChildren={(section) => section.children}
        selectionMode="single"
        onSelectionChange={(ids: string[]) => ids}
      />
    </main>,
  );
}
