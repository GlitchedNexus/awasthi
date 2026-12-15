import {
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
  ApprovalStatus,
  ConfirmDialog,
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
  Pagination,
  type ApprovalStatusValue,
  type ButtonProps,
  type DataTableColumn,
  type CommandMenuItem,
} from "zai";
import "zai/fonts.css";
import "zai/styles.css";
import { createRoot } from "react-dom/client";

const button: ButtonProps = { variant: "secondary", children: "Continue" };
const columns: DataTableColumn<string>[] = [
  { id: "name", header: "Project", cell: (name) => <Badge>{name}</Badge> },
];
const commands: CommandMenuItem[] = [
  { id: "continue", label: "Continue", onSelect: () => root?.focus() },
];
const status: ApprovalStatusValue = "approved";
const root = document.getElementById("root");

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
      <ApprovalStatus status={status} />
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
    </main>,
  );
}
