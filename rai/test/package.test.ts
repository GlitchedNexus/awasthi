import assert from "node:assert/strict";
import { readFileSync, readdirSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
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
  Logo,
  AppSwitcher,
  UserMenu,
  FilterBar,
  Histogram,
  DonutChart,
  ScatterChart,
  WaterfallChart,
  Card,
  Grid,
  Stack,
  Separator,
  DatePicker,
  FileUpload,
  SheetRoot,
  SheetTrigger,
  Container,
  Sidebar,
  Toolbar,
  ToolbarButton,
  SplitPane,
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
  CommandMenu,
  DataTable,
  EmptyState,
  PageHeader,
  Button,
  Progress,
  CopyButton,
  ToastProvider,
  Tooltip,
  Checkbox,
  DialogRoot,
  Input,
  Textarea,
  RadioGroup,
  Radio,
  Switch,
  NavigationShell,
  SelectRoot,
  TabsRoot,
  Alert,
  BreadcrumbItem,
  Breadcrumbs,
  ComboboxRoot,
  ConfirmDialog,
  MenuRoot,
  Pagination,
  PopoverRoot,
  Skeleton,
  Icon,
  Timeline,
  TimelineItem,
  DiffView,
  BarChart,
  LineChart,
  Heatmap,
  StatTile,
  Meter,
  SegmentedBar,
  Text,
  TreeList,
  TreeTable,
  GanttChart,
  type TreeOptions,
} from "@glitchednexus/rai";
import { CheckIcon } from "lucide-react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import ts from "typescript";
import pkg from "../package.json" with { type: "json" };
import { checkPreview } from "../scripts/verify-release.ts";
import { checkContents } from "../scripts/pack-release.ts";
import api from "./public-api.json" with { type: "json" };

function firstCapture(match: RegExpMatchArray) {
  assert.ok(match[1], "Expected a capture in " + match[0]);
  return match[1];
}

await test("npm must preview the same package and bytes as the tested archive", () => {
  const report = { id: pkg.name + "@" + pkg.version, integrity: "sha512-example" };
  checkPreview({ [pkg.name]: report }, report.integrity);
  checkPreview(report, report.integrity);
  assert.throws(
    () => checkPreview({ ...report, id: "other@1.0.0" }, report.integrity),
    /Unexpected npm package/,
  );
  assert.throws(() => checkPreview(report, "sha512-changed"), /integrity mismatch/);
});

await test("release archives reject extra files, missing assets and duplicate entries", () => {
  const paths = [
    "README.md",
    "LICENSE",
    "package.json",
    ...pkg.files.filter((path) => path !== "dist" && !path.includes("*")),
    ...readdirSync("src/brand")
      .filter((file) => file.endsWith(".svg"))
      .map((file) => "src/brand/" + file),
    ...readdirSync("dist", { recursive: true, withFileTypes: true })
      .filter((file) => file.isFile())
      .map((file) => join(file.parentPath, file.name).replaceAll("\\", "/")),
  ].map((path) => "package/" + path);
  const css = readFileSync("dist/fonts.css", "utf8");
  checkContents(paths, css);
  for (const extra of [
    "package/dist/debug.js",
    "package/src/fixtures/tree.ts",
    "package/LICENSE",
  ]) {
    assert.throws(() => checkContents([...paths, extra], css), /Unexpected Rai archive contents/);
  }
  for (const suffix of ["index.d.mts", ".woff2", "geist-LICENSE"]) {
    assert.throws(
      () =>
        checkContents(
          paths.filter((path) => !path.endsWith(suffix)),
          css,
        ),
      /Unexpected Rai archive contents/,
    );
  }
});

await test("ARC-008 package paths and built exports match the reviewed public API", async () => {
  assert.deepEqual(pkg.exports, api.entryPoints);
  const runtime = await import("@glitchednexus/rai");
  assert.deepEqual(Object.keys(runtime).sort(), api.runtime);

  const entry = pkg.exports["."].types;
  const program = ts.createProgram([entry], { noLib: true, noResolve: true });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(entry);
  assert.ok(source, "Missing built declarations at " + entry);
  const module = checker.getSymbolAtLocation(source);
  assert.ok(module, "Expected the declaration entry to be a module");
  const names = checker.getExportsOfModule(module).map((symbol) => symbol.name);
  assert.deepEqual(names.sort(), [...api.runtime, ...api.types].sort());
});

await test("ARC-008 private helpers and fixtures cannot be imported from the package", async () => {
  for (const path of [
    "internal/tree/tree-core",
    "fixtures/charts",
    "src/internal/utils/class-name",
    "src/fixtures/tree",
  ]) {
    await assert.rejects(import(`@glitchednexus/rai/${path}`), {
      code: "ERR_PACKAGE_PATH_NOT_EXPORTED",
    });
  }
});

await test("the public component entry keeps its client boundary and renders on the server", () => {
  const entry = readFileSync(new URL(import.meta.resolve("@glitchednexus/rai")), "utf8");
  assert.match(entry, /^\s*["']use client["'];/);

  const html = renderToString(
    createElement(
      "main",
      null,
      createElement(Button, null, "Save"),
      createElement(Input, { "aria-label": "Email", type: "email" }),
      createElement(Checkbox, { "aria-label": "Updates" }),
      createElement(Textarea, { "aria-label": "Summary", rows: 4 }),
      createElement(Switch, { "aria-label": "Sync" }),
      createElement(
        RadioGroup,
        { "aria-label": "Visibility" },
        createElement(Radio, { value: "private", "aria-label": "Private" }),
      ),
      createElement(DialogRoot, null),
      createElement(SelectRoot, null),
      createElement(TabsRoot, null),
    ),
  );
  assert.match(html, /class="rai-button"/);
  assert.match(html, /class="rai-input"/);
  assert.match(html, /class="rai-checkbox"/);
  assert.match(html, /<textarea[^>]*rows="4"/);
  assert.match(html, /role="switch"/);
  assert.match(html, /role="radiogroup"/);
  assert.match(html, /role="radio"/);
});

await test("the CSS export includes compiled component styles and central tokens", () => {
  const css = readFileSync(new URL(import.meta.resolve("@glitchednexus/rai/styles.css")), "utf8");
  assert.match(css, /\.rai-layout-header\{[^}]*min-block-size:3rem/);
  assert.match(css, /\.rai-layout-header\{[^}]*min-block-size:calc\(3\.25rem \+ 1px\)/);
  assert.match(
    css,
    /@media[^{}]*24rem[^{}]*\{\.rai-shell \.rai-layout-header \.rai-tabs-tab\{[^}]*padding-inline:calc\(var\(--rai-space\) \* 2\)/,
  );
  assert.match(css, /\.rai-dialog\b/);
  for (const selector of [
    "rai-textarea",
    "rai-switch",
    "rai-radio-group",
    "rai-radio-indicator",
    "rai-progress",
    "rai-copy-icon",
    "rai-toast",
    "rai-tooltip",
    "rai-badge",
    "rai-card",
    "rai-grid",
    "rai-stack",
    "rai-separator",
    "rai-date-picker",
    "rai-file-upload",
    "rai-sheet",
    "rai-container",
    "rai-text",
    "rai-sidebar",
    "rai-toolbar",
    "rai-split-pane",
    "rai-calendar",
    "rai-range-trigger",
    "rai-context-trigger",
    "rai-stepper",
    "rai-multi-select",
    "rai-password",
    "rai-pin-input",
    "rai-number-input",
    "rai-toggle-group",
    "rai-slider",
    "rai-search-input",
    "rai-page-header",
    "rai-empty-state",
    "rai-command-menu",
    "rai-table",
    "rai-menu",
    "rai-popover",
    "rai-alert",
    "rai-breadcrumb",
    "rai-confirm-form",
    "rai-skeleton",
    "rai-pagination",
    "rai-combobox",
    "rai-icon",
    "rai-timeline",
    "rai-diff",
    "rai-chart",
    "rai-chart-tooltip",
    "rai-sparkline",
    "rai-stat",
    "rai-meter",
    "rai-segmented",
    "rai-heatmap",
    "rai-tree",
    "rai-tree-table",
    "rai-gantt",
  ]) {
    assert.ok(css.includes(`.${selector}`), `Missing packaged style for .${selector}`);
  }
  assert.match(css, /--rai-color-divider:/);
  assert.match(css, /--rai-color-action:/);
  assert.match(css, /--rai-color-warning:/);
  assert.match(css, /--rai-focus-ring:/);
  assert.match(css, /--rai-icon-stroke:/);
  assert.match(css, /--rai-blue-650:#[0-9a-f]{6}/);
  assert.match(css, /--rai-chart-on-6:/);
  assert.match(css, /--rai-chart-scale-7:/);
  assert.match(css, /--rai-chart-8:light-dark\(var\(--rai-jade-500\),var\(--rai-jade-450\)\)/);
  assert.match(css, /--rai-text-display:/);
  assert.match(css, /\.rai-display\b/);
  assert.match(css, /\.rai-metadata\b/);
  assert.match(css, /\.rai-description\b/);
  assert.doesNotMatch(css, /@(?:apply|theme|reference)\b/);

  const theme = readFileSync(
    new URL(import.meta.resolve("@glitchednexus/rai/tailwind.css")),
    "utf8",
  );
  for (const [name, weight] of Object.entries({ light: 300, regular: 400, medium: 500 })) {
    assert.ok(css.includes(`--rai-weight-${name}:${weight}`));
    assert.ok(css.includes(`font-weight:var(--rai-weight-${name})`));
    assert.ok(theme.includes(`--font-weight-rai-${name}: var(--rai-weight-${name})`));
  }
  assert.match(theme, /--color-rai-action:\s*var\(--rai-color-action\)/);
});

await test("the shell server-renders the selected page and header tabs", () => {
  const html = renderToString(
    createElement(NavigationShell, {
      logo: "Rai",
      pages: [
        {
          id: "home",
          label: "Home",
          tabs: [{ id: "overview", label: "Overview", pageLayout: "Workspace activity" }],
        },
      ],
    }),
  );
  assert.match(html, /role="tablist"/);
  assert.match(html, /Workspace activity/);
  assert.match(html, /aria-expanded="false"/);
});

await test("the workspace components render from the package without browser globals", () => {
  const html = renderToString(
    createElement(
      "main",
      null,
      createElement(PageHeader, {
        title: "Projects",
        actions: createElement(CommandMenu, { commands: [] }),
      }),
      createElement(Badge, null, "Queued"),
      createElement(DataTable<string>, {
        caption: "Build history",
        rows: [],
        columns: [{ id: "id", header: "ID", cell: (row) => row }],
        getRowId: (row) => row,
        empty: createElement(EmptyState, { title: "No builds yet" }),
      }),
    ),
  );
  for (const label of ["Projects", "Commands", "Queued", "Build history", "No builds yet"]) {
    assert.ok(html.includes(label));
  }
});

await test("feedback components render on the server without clipboard or portal access", () => {
  const html = renderToString(
    createElement(
      ToastProvider,
      null,
      createElement(Progress, { value: 65, label: "Exporting", locale: "en" }),
      createElement(Tooltip, {
        content: "Copy report link",
        children: createElement(CopyButton, { text: "Atlas" }),
      }),
    ),
  );
  assert.match(html, /role="progressbar"/);
  assert.match(html, /65%/);
  assert.match(html, /data-copy-state="idle"/);
  assert.match(html, /aria-describedby=/);
});

await test("navigation and status components render on the server", () => {
  const html = renderToString(
    createElement(
      "main",
      null,
      createElement(
        Breadcrumbs,
        null,
        createElement(BreadcrumbItem, { href: "/registry", children: "Registry" }),
        createElement(BreadcrumbItem, { current: true, children: "Ledger" }),
      ),
      createElement(Badge, { tone: "warning", icon: CheckIcon }, "Changes requested"),
      createElement(Icon, { icon: CheckIcon, label: "Verified" }),
      createElement(Alert, { tone: "warning", title: "Changes requested" }),
      createElement(Skeleton, { lines: 2 }),
      createElement(Pagination, { page: 2, pageCount: 9, onPageChange: () => {} }),
      createElement(MenuRoot, null),
      createElement(PopoverRoot, null),
      createElement(ComboboxRoot, null),
      createElement(ConfirmDialog, {
        title: "Reject?",
        confirmLabel: "Reject",
        onConfirm: () => {},
      }),
    ),
  );
  assert.match(html, /<nav aria-label="Breadcrumb"/);
  assert.match(html, /aria-current="page"[^>]*>Ledger/);
  assert.match(html, /data-tone="warning"[^>]*><svg[^>]*aria-hidden="true"/);
  assert.match(
    html,
    /<svg[^>]*role="img"[^>]*aria-label="Verified"|<svg[^>]*aria-label="Verified"[^>]*role="img"/,
  );
  assert.match(html, /role="status"/);
  assert.match(
    html,
    /aria-label="Page 2"[^>]*aria-current="page"|aria-current="page"[^>]*aria-label="Page 2"/,
  );
  assert.match(html, /Page 2 of 9/);
});

await test("history components render on the server with fixed locale and time zone", () => {
  const html = renderToString(
    createElement(
      Timeline,
      { "aria-label": "Review history", locale: "en-GB", timeZone: "UTC" },
      createElement(
        TimelineItem,
        { title: "Approved", actor: "Priya Raman", time: "2026-12-03T14:05:00Z", tone: "success" },
        createElement(DiffView, {
          changes: [
            { field: "criticality", label: "Criticality", before: "Medium", after: "High" },
          ],
        }),
      ),
    ),
  );
  assert.match(html, /<ol aria-label="Review history" class="rai-timeline"/);
  assert.match(
    html,
    /<time[^>]*dateTime="2026-12-03T14:05:00.000Z"[^>]*>3 Dec 2026, 14:05<\/time>/,
  );
  assert.match(html, /<del>Medium<\/del>/);
  assert.match(html, /<ins>High<\/ins>/);
});

await test("charts and figures render on the server at a fallback width", () => {
  const days = [1, 2, 3].map((day) => ({ day: new Date(Date.UTC(2026, 8, day)), value: day * 10 }));
  const html = renderToString(
    createElement(
      "main",
      null,
      createElement(BarChart<{ week: string; count: number }>, {
        title: "Deployments",
        data: [{ week: "Week 1", count: 4 }],
        category: (row) => row.week,
        series: [{ id: "count", label: "Deployments", value: (row) => row.count }],
      }),
      createElement(LineChart<(typeof days)[number]>, {
        title: "Latency",
        data: days,
        x: (row) => row.day,
        series: [{ id: "value", label: "Latency", value: (row) => row.value }],
        locale: "en",
        timeZone: "UTC",
      }),
      createElement(Heatmap<{ day: string; hour: string; value: number }>, {
        title: "Activity",
        data: [{ day: "Mon", hour: "09", value: 3 }],
        x: (cell) => cell.hour,
        y: (cell) => cell.day,
        value: (cell) => cell.value,
      }),
      createElement(StatTile, { label: "Workspaces", value: 12_940, locale: "en" }),
      createElement(Meter, { label: "Storage used", value: 86, warningAt: 80, locale: "en" }),
      createElement(SegmentedBar, {
        label: "Storage by type",
        parts: [{ id: "images", label: "Images", value: 3 }],
      }),
    ),
  );
  assert.match(html, /<figure class="rai-chart rai-bar-chart"/);
  assert.match(html, /aria-roledescription="chart"[^>]*aria-label="Deployments"/);
  assert.match(html, /viewBox="0 0 640 240"/);
  assert.match(html, /Sep 2/);
  assert.match(html, /role="meter"/);
  assert.match(html, /Near limit/);
  assert.match(html, /12.9K/);
  assert.match(html, /aria-label="Storage by type"/);
});

await test("Text renders styled semantic markup on the server", () => {
  const html = renderToString(
    createElement(Text, { as: "h2", variant: "heading", weight: "regular" }, "Projects"),
  );
  assert.match(html, /<h2 class="rai-text" data-variant="heading"/);
  assert.match(html, /font-weight:var\(--rai-weight-regular\)/);
});

await test("trees render their open rows on the server with one tab stop", () => {
  type Folder = { id: string; name: string; children?: Folder[] };
  const folders: Folder[] = [
    { id: "docs", name: "Documents", children: [{ id: "cv", name: "CV.pdf" }] },
    { id: "photos", name: "Photos", children: [{ id: "beach", name: "Beach.jpg" }] },
  ];
  const accessors: TreeOptions<Folder> = {
    items: folders,
    getItemId: (node) => node.id,
    getItemLabel: (node) => node.name,
    getChildren: (node) => node.children,
    defaultExpandedIds: ["docs"],
  };
  const html = renderToString(
    createElement(
      "main",
      null,
      createElement(TreeList<Folder>, { "aria-label": "Files", ...accessors }),
      createElement(TreeTable<Folder>, {
        caption: "Files",
        columns: [{ id: "name", header: "Name", cell: (node) => node.name }],
        ...accessors,
      }),
    ),
  );
  assert.match(html, /role="tree" aria-label="Files"/);
  assert.match(html, /role="treegrid"/);
  assert.match(html, /aria-level="2"[^>]*>.*CV\.pdf/);
  assert.doesNotMatch(html, /Beach\.jpg/);
  assert.equal(html.match(/tabindex="0"/g)?.length, 2);
});

await test("the Gantt chart renders the same schedule on the server with a fixed today", () => {
  const day = (text: string) => new Date(`${text}T00:00:00Z`);
  type Task = {
    id: string;
    name: string;
    children?: Task[];
    start?: Date;
    end?: Date;
    milestone?: boolean;
    after?: string[];
  };
  const tasks: Task[] = [
    {
      id: "design",
      name: "Design",
      children: [
        { id: "draft", name: "Draft", start: day("2026-01-05"), end: day("2026-01-09") },
        {
          id: "review",
          name: "Review",
          start: day("2026-01-12"),
          milestone: true,
          after: ["draft"],
        },
      ],
    },
  ];
  const html = renderToString(
    createElement(GanttChart<Task>, {
      title: "Plan",
      items: tasks,
      getItemId: (task) => task.id,
      getItemLabel: (task) => task.name,
      getChildren: (task) => task.children,
      start: (task) => task.start ?? null,
      end: (task) => task.end ?? null,
      milestone: (task) => task.milestone === true,
      dependencies: (task) => task.after,
      locale: "en",
      timeZone: "UTC",
      today: day("2026-01-07"),
    }),
  );
  assert.match(html, /role="treegrid" aria-label="Plan"/);
  assert.match(html, /Jan 9, 2026/);
  assert.match(html, /Duration 5 days/);
  assert.match(html, /data-dependency="draft&gt;review"/);
  assert.match(html, />Today</);
});

await test("layout and form components render from the package on the server", () => {
  const html = renderToString(
    createElement(
      Grid,
      null,
      createElement(
        Card,
        null,
        createElement(
          Stack,
          null,
          createElement(DatePicker, { "aria-label": "Publish date" }),
          createElement(Separator),
          createElement(FileUpload, { "aria-label": "Cover" }),
          createElement(SheetRoot, null, createElement(SheetTrigger, null, "Details")),
        ),
      ),
    ),
  );
  assert.match(html, /type="date"/);
  assert.match(html, /type="file"/);
  assert.match(html, /role="separator"/);
  assert.match(html, /Details/);
});

await test("workspace components expose navigation, actions and a resizable divider on the server", () => {
  const html = renderToString(
    createElement(
      Container,
      null,
      createElement(SplitPane, {
        label: "Library",
        defaultSize: 35,
        primary: createElement(
          Sidebar,
          { "aria-label": "Library" },
          createElement("a", { href: "/files" }, "Files"),
        ),
        secondary: createElement(
          Toolbar,
          { "aria-label": "Actions" },
          createElement(ToolbarButton, null, "Print"),
        ),
      }),
    ),
  );
  assert.match(html, /<nav/);
  assert.match(html, /role="toolbar"/);
  assert.match(html, /aria-valuenow="35"/);
  assert.match(html, /Print/);
});

await test("density and motion tokens are included in the published styles", () => {
  const css = readFileSync(new URL(import.meta.resolve("@glitchednexus/rai/styles.css")), "utf8");
  for (const mode of ["compact", "default", "comfortable"]) {
    assert.ok(css.includes(`data-rai-density=${mode}`));
  }
  for (const token of [
    "control-height",
    "panel-padding",
    "duration-panel",
    "ease-out",
    "shadow-raised",
    "gutter",
    "content-width",
  ]) {
    assert.ok(css.includes(`--rai-${token}:`));
  }
});

await test("the built controls render searchable, numeric, range and toggle inputs on the server", () => {
  const html = renderToString(
    createElement(
      "form",
      null,
      createElement(SearchInput, { "aria-label": "Search" }),
      createElement(NumberInput, { "aria-label": "Copies", defaultValue: 3 }),
      createElement(Slider, { label: "Width", defaultValue: [10, 20] }),
      createElement(
        ToggleGroup,
        { "aria-label": "Types", defaultValue: ["pdf"] },
        createElement(ToggleGroupItem, { value: "pdf" }, "PDF"),
      ),
    ),
  );
  assert.match(html, /type="search"/);
  assert.match(html, /value="3"/);
  assert.equal(html.match(/type="range"/g)?.length, 2);
  assert.match(html, /aria-pressed="true"/);
});

await test("the public logo is a text-free square SVG", () => {
  const svg = readFileSync(new URL(import.meta.resolve("@glitchednexus/rai/logo.svg")), "utf8");
  assert.match(svg, /viewBox="0 0 64 64"/);
  assert.match(svg, /<path\b/);
  assert.doesNotMatch(svg, /<(text|image|foreignObject)\b/i);
});

await test("standalone token exports cover every theme, density and custom property", async () => {
  const css = readFileSync(new URL(import.meta.resolve("@glitchednexus/rai/tokens.css")), "utf8");
  assert.doesNotMatch(css, /\.rai-|@import/);
  const keys = [...new Set([...css.matchAll(/(--rai-[\w-]+):/g)].map(firstCapture))].sort((a, b) =>
    a.localeCompare(b),
  );
  const { default: tokens } = await import("@glitchednexus/rai/tokens.json", {
    with: { type: "json" },
  });
  for (const scheme of ["light", "dark"] as const) {
    for (const [mode, units] of [
      ["compact", 8],
      ["default", 10],
      ["comfortable", 12],
    ] as const) {
      const values = tokens[scheme][mode];
      assert.deepEqual(
        Object.keys(values).sort((a, b) => a.localeCompare(b)),
        keys,
      );
      assert.doesNotMatch(JSON.stringify(values), /var\(|light-dark\(/);
      assert.equal(values["--rai-control-height"], `calc(0.25rem * ${units})`);
      assert.equal(
        values["--rai-color-background"],
        values[scheme === "light" ? "--rai-gray-0" : "--rai-gray-975"],
      );
    }
  }
  assert.notEqual(
    tokens.light.default["--rai-shadow-raised"],
    tokens.dark.default["--rai-shadow-raised"],
  );
});

await test("calendar, navigation and access controls render without a browser", () => {
  const html = renderToString(
    createElement(
      "div",
      null,
      createElement(Calendar, { mode: "single", defaultMonth: new Date(2026, 9, 1) }),
      createElement(DateRangePicker, { label: "Period" }),
      createElement(
        ContextMenuRoot,
        null,
        createElement(ContextMenuTrigger, null, "Project"),
        createElement(ContextMenuContent, null, createElement(ContextMenuItem, null, "Pin")),
      ),
      createElement(Stepper, { steps: ["Profile", "Confirm"], current: 0 }),
      createElement(MultiSelect, {
        options: [{ value: "app", label: "Application" }],
        placeholder: "Channels",
      }),
      createElement(PasswordInput, { "aria-label": "Password" }),
      createElement(
        FieldRoot,
        null,
        createElement(FieldLabel, null, "Code"),
        createElement(PinInput, { length: 4 }),
      ),
    ),
  );
  assert.match(html, /October 2026/);
  assert.match(html, /Period/);
  assert.match(html, /Project/);
  assert.match(html, /aria-current="step"/);
  assert.match(html, /Channels/);
  assert.match(html, /type="password"/);
  assert.equal(html.match(/rai-pin-slot/g)?.length, 4);
});

await test("each component family has exactly one maturity classification", async () => {
  const { default: catalog } = await import("../src/maturity.json", { with: { type: "json" } });
  const entry = readFileSync("src/index.ts", "utf8");
  const families = [
    ...new Set(Array.from(entry.matchAll(/from "\.\/components\/([\w-]+)\//g), firstCapture)),
  ];
  const compare = (a: string, b: string) => a.localeCompare(b);
  assert.deepEqual(
    [...catalog.established, ...catalog.preview].sort(compare),
    families.sort(compare),
  );
});

await test("release preparation previews, updates and refuses empty follow-up releases", () => {
  const temp = mkdtempSync(join(tmpdir(), "rai-release-"));
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [resolve("scripts/prepare-release.ts"), ...args], {
      cwd: temp,
      encoding: "utf8",
    });
  try {
    const pkg = join(temp, "package.json");
    const log = join(temp, "CHANGELOG.md");
    writeFileSync(pkg, JSON.stringify({ name: "demo", version: "1.2.3" }));
    writeFileSync(
      log,
      "# Changes\n\n## Unreleased\n\n- New controls\n\n## 1.2.3 — 2026-01-01\n\n- Earlier changes\n",
    );
    assert.match(run("minor").stdout, /1\.3\.0/);
    assert.match(readFileSync(pkg, "utf8"), /1\.2\.3/);
    assert.equal(run("minor", "--write").status, 0);
    assert.equal(JSON.parse(readFileSync(pkg, "utf8")).version, "1.3.0");
    assert.match(readFileSync(log, "utf8"), /## 1\.3\.0 .*\n\n- New controls/);
    assert.notEqual(run("patch", "--write").status, 0);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

await test("workspace details render on the server with escaped code and accessible initials", () => {
  const html = renderToString(
    createElement(
      "main",
      null,
      createElement(Banner, null, "Workspace ready"),
      createElement(Avatar, { name: "Sam Lee" }),
      createElement(AvatarGroup, { members: [{ id: "alex", name: "Alex Chen" }] }),
      createElement(DescriptionList, {
        items: [{ term: "Shortcut", description: createElement(Kbd, null, "K") }],
      }),
      createElement(
        AccordionRoot,
        { defaultValue: ["config"] },
        createElement(
          AccordionItem,
          { value: "config" },
          createElement(AccordionTrigger, null, "Configuration"),
          createElement(
            AccordionPanel,
            null,
            createElement(CodeBlock, {
              label: "Config",
              language: "json",
              code: '{"value":"<unsafe>"}',
            }),
          ),
        ),
      ),
    ),
  );
  assert.match(html, /aria-label="Sam Lee"/);
  assert.match(html, /Alex Chen/);
  assert.match(html, /&lt;unsafe&gt;/);
  assert.match(html, /Workspace ready/);
  assert.match(html, /<kbd/);
});

await test("workspace controls and logo assets ship with the package", () => {
  const html = renderToString(
    createElement(
      "main",
      null,
      createElement(Logo, { label: "Rai" }),
      createElement(AppSwitcher, {
        value: "a",
        apps: [{ id: "a", label: "Studio" }],
        onValueChange: () => {},
      }),
      createElement(UserMenu, { name: "Mira" }),
      createElement(FilterBar, { query: "", label: "Search projects", onQueryChange: () => {} }),
    ),
  );
  assert.match(html, /Studio/);
  assert.match(html, /Account, Mira/);
  assert.match(html, /Search projects/);
  const { path } = JSON.parse(readFileSync("src/brand/lattice.json", "utf8"));
  assert.ok(html.includes(path));
  for (const file of ["logo", "app-icon", "pattern", "favicon"]) {
    const svg = readFileSync(
      new URL(import.meta.resolve("@glitchednexus/rai/" + file + ".svg")),
      "utf8",
    );
    assert.ok(svg.includes(path));
  }
});

await test("analytics figures render their plots and data tables on the server", () => {
  const data = [2, 4];
  const options = { title: "Measurements", category: String, data };
  // Keep each chart paired with its own props for both render modes.
  const charts = [
    (defaultView?: "table") => createElement(Histogram, { ...options, bins: 2, defaultView }),
    (defaultView?: "table") =>
      createElement(DonutChart<number>, { ...options, value: Number, defaultView }),
    (defaultView?: "table") =>
      createElement(ScatterChart<number>, {
        ...options,
        x: Number,
        y: Number,
        xLabel: "Changes",
        yLabel: "Seconds",
        defaultView,
      }),
    (defaultView?: "table") =>
      createElement(WaterfallChart<number>, { ...options, change: Number, defaultView }),
  ];
  for (const chart of charts) {
    const html = renderToString(chart());
    assert.match(html, /aria-roledescription="chart"/);
    assert.doesNotMatch(html, /NaN|Infinity/);
    assert.match(renderToString(chart("table")), /<caption[^>]*>Measurements<\/caption>/);
  }
});

await test("modular CSS exports reconstruct the full cascade without duplicated tokens", () => {
  const read = (name: string) =>
    readFileSync(new URL(import.meta.resolve("@glitchednexus/rai/" + name + ".css")), "utf8");
  const groups = ["core", "forms", "layout", "overlays", "charts", "advanced"];
  const files = readdirSync("src/components", { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".css"))
    .map((file) => resolve("src/components", file));
  const imports = groups.flatMap((group) =>
    Array.from(
      readFileSync("src/styles/" + group + ".css", "utf8").matchAll(
        /@import "([.][.]\/components\/[^"]+)";/g,
      ),
      (match) => resolve("src/styles", firstCapture(match)),
    ),
  );
  const compare = (a: string, b: string) => a.localeCompare(b);
  assert.deepEqual(imports.sort(compare), files.sort(compare));
  const modules = groups.map(read);
  const expected = [
    ".rai-button{",
    ".rai-filter-bar{",
    ".rai-layout-header{",
    ".rai-menu{",
    ".rai-chart{",
    ".rai-tree{",
  ];
  modules.forEach((css, index) => {
    assert.doesNotMatch(css, /@(?:import|apply|theme|reference)\b|@layer part-/);
    assert.equal(css.includes("--rai-color-action:"), index === 0);
    for (const [owner, selector] of expected.entries())
      assert.equal(
        css.includes(selector),
        owner === index,
        groups[index] + " ownership of " + selector,
      );
  });
  const styles = read("styles-no-fonts");
  assert.equal(modules.join("").replaceAll("}@layer rai{", ""), styles);
  assert.doesNotMatch(styles, /@font-face|\.woff2/);
  const fonts = read("fonts");
  assert.equal(read("styles"), fonts + styles);
  assert.match(fonts, /'Geist Variable'/);
  assert.match(fonts, /'Geist Mono Variable'/);
  const assets = Array.from(fonts.matchAll(/url\(([^)]+)\)/g), firstCapture);
  assert.ok(assets.length >= 2);
  for (const asset of assets) {
    const url = new URL(asset, import.meta.resolve("@glitchednexus/rai/fonts.css"));
    assert.equal(readFileSync(url).toString("ascii", 0, 4), "wOF2");
  }
});
