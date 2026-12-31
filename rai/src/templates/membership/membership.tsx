import { useState } from "react";
import {
  Alert,
  BaseLayout,
  Button,
  Card,
  Container,
  FieldRoot,
  FieldLabel,
  Input,
  MultiSelect,
  NavigationShell,
  PageHeader,
  PasswordInput,
  PinInput,
  Stack,
  Stepper,
  Switch,
  SelectRoot,
  SelectContent,
  SelectItem,
  SelectTrigger,
  Grid,
} from "../../index";

type Member = { name: string; role: string };
const roles = { viewer: "Viewer", editor: "Editor", admin: "Administrator" };
const initialMembers: Member[] = [
  { name: "Sam Park", role: "editor" },
  { name: "Taylor Reed", role: "viewer" },
];

function Team({
  members,
  setMembers,
}: {
  members: Member[];
  setMembers: (next: Member[]) => void;
}) {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  function update(index: number, role: string) {
    setMembers(members.map((item, i) => (i === index ? { ...item, role } : item)));
    setMessage("Role updated.");
  }
  return (
    <Container className="rai-template">
      <Stack gap={6}>
        <PageHeader
          title="Team"
          description="Manage access to Design studio. Changes stay in this demo."
        />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const next = name.trim();
            if (members.some((m) => m.name.toLowerCase() === next.toLowerCase())) {
              setMessage("This person is already a member.");
              return;
            }
            setMembers([...members, { name: next, role: "viewer" }]);
            setMessage(`${next} added as a viewer.`);
            setName("");
          }}
        >
          <Stack direction="row" wrap align="end">
            <FieldRoot>
              <FieldLabel>Member name</FieldLabel>
              <Input
                required
                pattern=".*\S.*"
                maxLength={48}
                value={name}
                onChange={(e) => setName(e.currentTarget.value)}
              />
            </FieldRoot>
            <Button type="submit">Add member</Button>
          </Stack>
        </form>
        {message && <Alert>{message}</Alert>}
        <Grid>
          {members.map((member, index) => (
            <Card key={member.name}>
              <Stack>
                <strong>{member.name}</strong>
                <FieldRoot>
                  <FieldLabel>Role for {member.name}</FieldLabel>
                  <SelectRoot
                    items={roles}
                    value={member.role}
                    onValueChange={(role) => {
                      if (role) update(index, role);
                    }}
                  >
                    <SelectTrigger />
                    <SelectContent>
                      {Object.entries(roles).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </SelectRoot>
                </FieldRoot>
                <Button
                  variant="secondary"
                  aria-label={`Remove ${member.name}`}
                  onClick={() => {
                    setMembers(members.filter((m) => m !== member));
                    setMessage(`${member.name} removed.`);
                  }}
                >
                  Remove
                </Button>
              </Stack>
            </Card>
          ))}
        </Grid>
      </Stack>
    </Container>
  );
}
const defaults = { name: "Alex Morgan", channels: ["projects"], digest: true };
function Account({
  saved,
  setSaved,
}: {
  saved: typeof defaults;
  setSaved: (next: typeof defaults) => void;
}) {
  const [draft, setDraft] = useState(saved);
  const [notice, setNotice] = useState(false);
  const dirty = draft !== saved;
  return (
    <Container className="rai-template rai-setup">
      <Stack gap={6}>
        <PageHeader
          title="Account settings"
          description="Personalize your demo profile and notifications."
        />
        <Card>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSaved(draft);
              setNotice(true);
            }}
          >
            <Stack gap={6}>
              <FieldRoot>
                <FieldLabel>Display name</FieldLabel>
                <Input
                  required
                  maxLength={48}
                  pattern=".*\S.*"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.currentTarget.value })}
                />
              </FieldRoot>
              <FieldRoot>
                <FieldLabel>Notification topics</FieldLabel>
                <MultiSelect
                  options={[
                    { label: "Projects", value: "projects" },
                    { label: "Comments", value: "comments" },
                    { label: "Mentions", value: "mentions" },
                  ]}
                  value={draft.channels}
                  onValueChange={(channels) => setDraft({ ...draft, channels })}
                />
              </FieldRoot>
              <label htmlFor="weekly">
                <Switch
                  id="weekly"
                  checked={draft.digest}
                  onCheckedChange={(digest) => setDraft({ ...draft, digest })}
                />{" "}
                Weekly digest
              </label>
              <Stack direction="row" wrap>
                <Button type="submit" disabled={!dirty}>
                  Save changes
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!dirty}
                  onClick={() => {
                    setDraft(saved);
                    setNotice(false);
                  }}
                >
                  Discard
                </Button>
              </Stack>
              {notice && !dirty && <Alert tone="success">Saved for this demo session.</Alert>}
            </Stack>
          </form>
        </Card>
      </Stack>
    </Container>
  );
}

export function Membership({ start = "account" }: { start?: "team" | "account" }) {
  const [members, setMembers] = useState(initialMembers);
  const [saved, setSaved] = useState(defaults);
  const [page, setPage] = useState<string>(start);
  return (
    <NavigationShell
      logo="Design studio"
      pageId={page}
      onPageChange={setPage}
      pages={[
        {
          id: "account",
          label: "Account",
          pageLayout: <Account saved={saved} setSaved={setSaved} />,
        },
        {
          id: "team",
          label: "Team",
          pageLayout: <Team members={members} setMembers={setMembers} />,
        },
      ]}
    />
  );
}

export function Authentication() {
  const [step, setStep] = useState(0);
  const [error, setError] = useState(false);
  const [code, setCode] = useState("");
  function move(next: number) {
    setCode("");
    setError(false);
    setStep(next);
  }
  if (step === 2) return <Membership />;
  return (
    <BaseLayout
      header={
        <>
          <strong>RAI</strong>
          <span className="rai-metadata">LOCAL DEMO</span>
        </>
      }
      pageLayout={
        <Container className="rai-template rai-setup">
          <Stack gap={6}>
            <Stepper
              steps={["Sign in", "Verify"]}
              current={step}
              onStepChange={move}
              aria-label="Account access"
            />
            <PageHeader
              title={step === 0 ? "Sign in" : "Verify access"}
              description="Use only the sample details shown here. Nothing is sent to a server."
            />
            <Card>
              <form
                key={step}
                autoComplete="off"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (step === 0) {
                    move(1);
                    return;
                  }
                  if (code === "123456") move(2);
                  else setError(true);
                }}
              >
                <Stack gap={4}>
                  {step === 0 ? (
                    <>
                      <FieldRoot>
                        <FieldLabel>Email</FieldLabel>
                        <Input type="email" readOnly value="alex@example.com" />
                      </FieldRoot>
                      <FieldRoot>
                        <FieldLabel>Sample password</FieldLabel>
                        <PasswordInput readOnly value="demo-only" autoComplete="off" />
                      </FieldRoot>
                    </>
                  ) : (
                    <FieldRoot invalid={error}>
                      <FieldLabel>Verification code</FieldLabel>
                      <PinInput
                        length={6}
                        value={code}
                        onValueChange={(next) => {
                          setCode(next);
                          setError(false);
                        }}
                        autoComplete="off"
                      />
                      <span>Enter the sample code 123456.</span>
                    </FieldRoot>
                  )}
                  {error && <Alert tone="danger">The code doesn't match. Try 123456.</Alert>}
                  <Button type="submit">{step === 0 ? "Continue" : "Verify"}</Button>
                </Stack>
              </form>
            </Card>
          </Stack>
        </Container>
      }
    />
  );
}
