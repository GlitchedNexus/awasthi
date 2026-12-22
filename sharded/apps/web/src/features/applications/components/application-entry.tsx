import type { Application } from '@/features/applications/assets/applications';
import {
  Badge,
  Button,
  DescriptionList,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
  DataTable,
  type DataTableColumn,
} from '@glitchednexus/rai';

const tones = {
  Approved: 'success',
  Submitted: 'info',
  Draft: 'neutral',
  'Changes requested': 'warning',
} as const;

function statusBadge(app: Application) {
  return <Badge tone={tones[app.status]}>{app.status}</Badge>;
}

const columns: DataTableColumn<Application>[] = [
  {
    id: 'name',
    header: 'Application',
    cell: (app) => (
      <div className="relative">
        <ApplicationEntry app={app} />
      </div>
    ),
    compare: (a, b) => a.name.localeCompare(b.name),
  },
  { id: 'code', header: 'Code', cell: (app) => app.code, metadata: true },
  {
    id: 'team',
    header: 'Owning team',
    cell: (app) => app.team,
    compare: (a, b) => a.team.localeCompare(b.team),
  },
  {
    id: 'status',
    header: 'Status',
    cell: statusBadge,
    compare: (a, b) => a.status.localeCompare(b.status),
  },
  { id: 'criticality', header: 'Criticality', cell: (app) => app.criticality },
  { id: 'updated', header: 'Last updated', cell: (app) => app.updated, metadata: true },
];

export function ApplicationTable({
  rows,
  activity = false,
}: {
  rows: readonly Application[];
  activity?: boolean;
}) {
  return (
    <DataTable
      caption={activity ? 'Application activity' : 'Applications'}
      columns={columns}
      hiddenColumnIds={activity ? ['code', 'criticality'] : undefined}
      rows={rows}
      getRowId={(app) => app.code}
    />
  );
}

export function ApplicationEntry({ app }: { app: Application }) {
  return (
    <DialogRoot>
      <DialogTrigger className="cursor-pointer text-left font-medium underline-offset-4 after:absolute after:inset-0 hover:underline">
        {app.name}
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{app.name}</DialogTitle>
        <DialogDescription>{app.description}</DialogDescription>
        <DescriptionList
          items={[
            { term: 'Status', description: statusBadge(app) },
            { term: 'Application code', description: app.code },
            { term: 'Owning team', description: app.team },
            { term: 'Criticality', description: app.criticality },
            { term: 'Last updated', description: app.updated },
          ]}
        />
        <DialogClose render={<Button variant="secondary" />}>Close details</DialogClose>
      </DialogContent>
    </DialogRoot>
  );
}
