'use client';

import { applications } from '@/features/applications/assets/applications';
import {
  NavigationShell,
  Badge,
  Container,
  EmptyState,
  FilterBar,
  PageHeader,
  SelectRoot,
  SelectTrigger,
  SelectContent,
  SelectItem,
  Stack,
} from '@glitchednexus/rai';
import { useState } from 'react';

import { ApplicationTable } from './application-entry';

const teams = [...new Set(applications.map((app) => app.team))].sort();
const statuses = [...new Set(applications.map((app) => app.status))].sort();

export function ApplicationRegistry() {
  const [query, setQuery] = useState('');
  const [team, setTeam] = useState('');
  const [status, setStatus] = useState('');
  const search = query.trim().toLowerCase();
  const results = applications.filter(
    (app) =>
      (!team || app.team === team) &&
      (!status || app.status === status) &&
      [app.code, app.name, app.description].some((value) => value.toLowerCase().includes(search)),
  );
  const filters = [
    { label: 'Team', all: 'All teams', options: teams, value: team, setValue: setTeam },
    { label: 'Status', all: 'All statuses', options: statuses, value: status, setValue: setStatus },
  ];
  function registryPage(activity: boolean) {
    return (
      <Container fluid>
        <Stack gap={4} className="py-rai-gutter">
          <PageHeader
            title={activity ? 'Activity' : 'Applications'}
            description={
              activity
                ? 'Latest update for each application, newest first.'
                : 'Choose an application to see details.'
            }
          />
          <FilterBar
            label="Search applications"
            query={query}
            onQueryChange={setQuery}
            resetLabel="Clear filters"
            onReset={
              query || team || status
                ? () => {
                    setTeam('');
                    setStatus('');
                  }
                : undefined
            }
          >
            <Stack direction="row" gap={2} wrap className="w-full sm:w-auto">
              {filters.map(({ label, all, options, value, setValue }) => (
                <SelectRoot
                  key={label}
                  value={value}
                  onValueChange={(next) => setValue(next ?? '')}
                  items={[
                    { label: all, value: '' },
                    ...options.map((option) => ({ label: option, value: option })),
                  ]}
                >
                  <SelectTrigger aria-label={label} className="w-full sm:w-48" />
                  <SelectContent>
                    <SelectItem value="">{all}</SelectItem>
                    {options.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </SelectRoot>
              ))}
            </Stack>
          </FilterBar>
          <Stack direction="row" align="center">
            <output className="rai-metadata">
              {results.length} {results.length === 1 ? 'application' : 'applications'}
            </output>
            <Badge>Sample data</Badge>
          </Stack>
          {!results.length ? (
            <EmptyState title="No applications match your filters." />
          ) : (
            <ApplicationTable rows={results} activity={activity} />
          )}
        </Stack>
      </Container>
    );
  }

  return (
    <NavigationShell
      logo="Sharded"
      pages={[
        { id: 'overview', label: 'Overview', pageLayout: registryPage(false) },
        { id: 'activity', label: 'Activity', pageLayout: registryPage(true) },
      ]}
    />
  );
}
