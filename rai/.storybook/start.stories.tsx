import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { CodeBlock, CopyButton, Logo } from "../src";
import { version } from "../package.json";

const install = "npm install @glitchednexus/rai";
const home = "./?path=/story/start-here--";
const stylesheets = [
  ["core.css", "Required tokens, typography, Text, Button, Checkbox, Input, Icon and Logo"],
  ["forms.css", "Fields, pickers, calendars, filters, selection controls and Popover"],
  ["layout.css", "Navigation, grids, cards, badges, avatars and loading states"],
  ["overlays.css", "Dialogs, menus, sheets, alerts, tooltips and toasts"],
  [
    "charts.css",
    "Charts, DataTable, Pagination, StatTile, Meter, Sparkline, SegmentedBar and Heatmap",
  ],
  ["advanced.css", "Timeline, DiffView, TreeList, TreeTable and GanttChart"],
  ["fonts.css", "Optional self-hosted Geist and Geist Mono"],
] as const;

function styleImports(...groups: string[]) {
  return ["core", ...groups].map((name) => `import "@glitchednexus/rai/${name}.css";`).join("\n");
}

const guides = [
  ["Installation", "Add Rai to a React 19 project", "installation"],
  ["Next.js", "Set up the App Router and client components", "next-js"],
  ["Tailwind", "Use Rai tokens in Tailwind CSS v4", "tailwind"],
] as const;
const examples = [
  ["Brand", "Lattice artwork and usage", "foundations-brand--overview"],
  ["Foundations", "Color, type and spacing", "foundations-design-guide--overview"],
  ["Components", "Button variants and controls", "components-button--primary"],
  ["Charts", "Explore an analytics dashboard", "patterns-analytics--overview"],
  ["Templates", "Try the Studio workspace", "templates-studio--dashboard"],
] as const;

function Header() {
  return (
    <header>
      <a href={home + "overview"} target="_top">
        <Logo size={21} /> Rai <span>v{version}</span>
      </a>
      <nav aria-label="Project links">
        <a href="https://www.npmjs.com/package/@glitchednexus/rai" target="_blank" rel="noreferrer">
          npm <ArrowUpRight size={14} />
        </a>
        <a
          href="https://github.com/GlitchedNexus/awasthi/tree/main/rai"
          target="_blank"
          rel="noreferrer"
        >
          GitHub <ArrowUpRight size={14} />
        </a>
      </nav>
    </header>
  );
}

function Links({
  title,
  rows,
  prefix,
}: {
  title: string;
  rows: readonly (readonly [string, string, string])[];
  prefix: string;
}) {
  return (
    <section className="rai-links">
      <h2>{title}</h2>
      <div>
        {rows.map(([name, summary, id]) => (
          <a key={id} href={prefix + id} target="_top">
            <strong>{name}</strong>
            <span>{summary}</span>
            <ArrowRight size={18} />
          </a>
        ))}
      </div>
    </section>
  );
}

function Introduction() {
  return (
    <main className="rai-start">
      <Header />
      <div className="rai-hero">
        <div>
          <h1>Rai</h1>
          <p>A React 19 design system for forms, dashboards and workspaces.</p>
          <div className="rai-command">
            <code>{install}</code>
            <CopyButton text={install} label="Copy" />
          </div>
        </div>
        <div className="rai-plate" aria-hidden="true">
          <Logo size={196} />
          <span>01 / Lattice</span>
          <span>64 × 64</span>
        </div>
      </div>
      <Links title="Get started" rows={guides} prefix={home} />
      <Links title="Explore" rows={examples} prefix="./?path=/story/" />
    </main>
  );
}

function Guide({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="rai-start">
      <Header />
      <article>
        <a href={home + "overview"} target="_top">
          ← Overview
        </a>
        <h1>{title}</h1>
        {children}
      </article>
    </main>
  );
}

const meta = {
  title: "Start here",
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Overview: Story = { render: () => <Introduction /> };
export const Installation: Story = {
  render: () => (
    <Guide title="Installation">
      <p>
        Start with a project using React 19 and React DOM 19. Rai ships compiled CSS and TypeScript
        declarations.
      </p>
      <CodeBlock label="Terminal" code={install} />
      <h2>Load styles once</h2>
      <p>
        Import the stylesheet in your application entry point. It includes Geist and Geist Mono. Use{" "}
        <code>@glitchednexus/rai/styles-no-fonts.css</code> if your app loads its own fonts.
      </p>
      <CodeBlock label="main.tsx" code={'import "@glitchednexus/rai/styles.css";'} />
      <h2>Render a component</h2>
      <CodeBlock
        label="SaveButton.tsx"
        code={
          'import { Button } from "@glitchednexus/rai";\n\nexport function SaveButton() {\n  return <Button>Save changes</Button>;\n}'
        }
      />
      <h2>Try a pattern or template</h2>
      <p>
        Open a story under Patterns or Templates, select <strong>Code</strong> and choose{" "}
        <strong>Copy</strong>. Paste into <code>Example.tsx</code>, install any extra packages
        listed at the top and render the default export. Remove the stylesheet import if your app
        already loads Rai’s styles.
      </p>
      <h2>Choose a smaller stylesheet</h2>
      <p>
        Replace the full stylesheet with <code>core.css</code> and the groups you need, in the order
        shown below. Import each file once. Add <code>fonts.css</code> if you want Rai’s fonts.
      </p>
      <table aria-label="Modular stylesheets">
        <thead>
          <tr>
            <th scope="col">Stylesheet</th>
            <th scope="col">Includes</th>
          </tr>
        </thead>
        <tbody>
          {stylesheets.map(([file, contents]) => (
            <tr key={file}>
              <th scope="row">
                <code>{file}</code>
              </th>
              <td>{contents}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <CodeBlock label="Form in a navigation shell" code={styleImports("forms", "layout")} />
      <CodeBlock label="BarChart or LineChart" code={styleImports("charts")} />
      <p>
        Some components use styles from more than one group. <code>TreeTable</code> uses the table
        styles in <code>charts.css</code>, and <code>GanttChart</code> uses both the table and chart
        frame.
      </p>
      <CodeBlock label="TreeTable or GanttChart" code={styleImports("charts", "advanced")} />
      <p>
        For <code>UserMenu</code>, load <code>layout.css</code> for the avatar before{" "}
        <code>overlays.css</code>. For <code>ConfirmDialog</code> with fields, load{" "}
        <code>forms.css</code> before <code>overlays.css</code>.
      </p>
      <h2>Choose a theme</h2>
      <p>
        Set <code>data-rai-theme</code> on the document root to <code>light</code> or{" "}
        <code>dark</code>. Omit it to follow the system theme.
      </p>
    </Guide>
  ),
};
export const NextJs: Story = {
  name: "Next.js",
  render: () => (
    <Guide title="Next.js">
      <p>Install Rai in your Next.js App Router project with React 19.</p>
      <CodeBlock label="Terminal" code={install} />
      <h2>Load global styles in the root layout</h2>
      <CodeBlock
        label="app/layout.tsx"
        code={
          'import "@glitchednexus/rai/styles.css";\n\nexport default function Layout({ children }: { children: React.ReactNode }) {\n  return <html lang="en"><body>{children}</body></html>;\n}'
        }
      />
      <p>
        The default stylesheet includes Geist and Geist Mono. If you use <code>next/font</code>,
        import <code>@glitchednexus/rai/styles-no-fonts.css</code> instead. Apply your font variable
        classes to <code>&lt;html&gt;</code> and map them to Rai’s tokens in your global CSS.
      </p>
      <CodeBlock
        label="globals.css"
        code={`:root {
  --rai-font-body: var(--font-geist-sans), system-ui, sans-serif;
  --rai-font-mono: var(--font-geist-mono), monospace;
}`}
      />
      <h2>Keep interactions in a Client Component</h2>
      <p>
        Put state and event handlers in the interactive component. Import it from your page to keep
        the rest of the page server rendered.
      </p>
      <CodeBlock
        label="app/Counter.tsx"
        code={`"use client";

import { useState } from "react";
import { Button } from "@glitchednexus/rai";

export default function Counter() {
  const [count, setCount] = useState(0);
  return <Button onClick={() => setCount(count + 1)}>Count {count}</Button>;
}`}
      />
    </Guide>
  ),
};
export const Tailwind: Story = {
  render: () => (
    <Guide title="Tailwind CSS v4">
      <p>
        With Tailwind v4 already configured, install Rai and use the following layer order in your
        global CSS. Load Tailwind and Rai once each.
      </p>
      <CodeBlock label="Terminal" code={install} />
      <CodeBlock
        label="globals.css"
        code={`@layer theme, base, rai, components, utilities;
@import "tailwindcss";
@import "@glitchednexus/rai/styles.css";
@import "@glitchednexus/rai/tailwind.css";`}
      />
      <h2>Use semantic colors</h2>
      <p>
        These utilities follow the selected Rai theme, including when visitors switch between light
        and dark mode.
      </p>
      <CodeBlock
        label="Panel.tsx"
        code={
          '<section className="bg-rai-surface text-rai-text rounded-rai-control p-4">\n  Project details\n</section>'
        }
      />
    </Guide>
  ),
};
