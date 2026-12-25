import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Button,
  Checkbox,
  FieldRoot,
  FieldLabel,
  FieldDescription,
  Input,
  Textarea,
  Radio,
  RadioGroup,
  Switch,
  Loader,
  SelectRoot,
  SelectTrigger,
  SelectItem,
  SelectContent,
  TabsRoot,
  TabsList,
  TabsTab,
  TabsPanel,
} from "../../index";

const palette = [
  "berry",
  "ultramarine",
  "jade",
  "surface-raised",
  "text-muted",
  "text",
  "surface",
  "info",
  "success",
  "warning",
  "danger",
];
function DesignGuide() {
  return (
    <main className="rai-guide">
      <header>
        <h1>Rai</h1>
        <span>Interface guide</span>
      </header>
      <section>
        <h2>Colour</h2>
        <div className="palette">
          {palette.map((token) => (
            <div key={token}>
              <div style={{ backgroundColor: `var(--rai-color-${token})` }} />
              {token}
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2>Typography</h2>
        <div className="specimens">
          <div>
            <strong className="rai-display">Workspace settings</strong>
            <p className="rai-description">Choose how your team receives updates.</p>
          </div>
          <code className="rai-metadata">BUILD 0042 / 12:48 UTC</code>
        </div>
      </section>
      <section>
        <h2>Controls</h2>
        <div>
          <TabsRoot defaultValue="profile">
            <TabsList aria-label="Workspace settings">
              <TabsTab value="profile">Profile</TabsTab>
              <TabsTab value="alerts">Notifications</TabsTab>
            </TabsList>
            <TabsPanel value="profile">
              <div className="controls">
                <FieldRoot>
                  <FieldLabel>Display name</FieldLabel>
                  <Input defaultValue="Taylor" />
                  <FieldDescription>Visible to your team.</FieldDescription>
                </FieldRoot>
                <FieldRoot>
                  <FieldLabel>Language</FieldLabel>
                  <SelectRoot defaultValue="English">
                    <SelectTrigger />
                    <SelectContent>
                      <SelectItem value="English">English</SelectItem>
                      <SelectItem value="French">French</SelectItem>
                    </SelectContent>
                  </SelectRoot>
                </FieldRoot>
                <FieldRoot>
                  <FieldLabel>About me</FieldLabel>
                  <Textarea rows={2} placeholder="Introduce yourself…" />
                </FieldRoot>
              </div>
            </TabsPanel>
            <TabsPanel value="alerts">
              <div className="controls">
                <label htmlFor="guide-sync">
                  <Switch id="guide-sync" defaultChecked /> Desktop notifications
                </label>
                <label htmlFor="guide-updates">
                  <Checkbox id="guide-updates" defaultChecked /> Email me a weekly summary
                </label>
                <RadioGroup aria-label="Notify me about" defaultValue="mentions">
                  <label htmlFor="guide-mentions">
                    <Radio id="guide-mentions" value="mentions" /> Mentions only
                  </label>
                  <label htmlFor="guide-all">
                    <Radio id="guide-all" value="all" /> All activity
                  </label>
                </RadioGroup>
              </div>
            </TabsPanel>
          </TabsRoot>
          <div className="actions">
            <Button>Save changes</Button>
            <Button variant="secondary">Cancel</Button>
            <Button disabled>Saving</Button>
            <Button variant="danger">Delete</Button>
          </div>
        </div>
      </section>
      <section>
        <h2>Loading</h2>
        <Loader label="Loading workspace" />
      </section>
    </main>
  );
}

const meta = {
  title: "Foundations/Design guide",
  component: DesignGuide,
  parameters: { layout: "fullscreen" },
  tags: ["!autodocs"],
} satisfies Meta<typeof DesignGuide>;
export default meta;
export const Overview: StoryObj<typeof meta> = {};
