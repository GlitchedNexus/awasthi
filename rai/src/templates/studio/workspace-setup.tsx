import { useState, useRef } from "react";
import {
  BaseLayout,
  Button,
  Card,
  Container,
  FieldLabel,
  FieldRoot,
  Input,
  PageHeader,
  Progress,
  Radio,
  RadioGroup,
  Stack,
} from "../../index";
import { ProjectDashboard } from "./project-dashboard";

const steps = ["Name your workspace", "Choose a density", "Review workspace"];
const modes = ["compact", "default", "comfortable"] as const;
export function WorkspaceSetup() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [density, setDensity] = useState<(typeof modes)[number]>("default");
  const page = useRef<HTMLDivElement>(null);
  function move(next: number) {
    setStep(next);
    requestAnimationFrame(() => {
      const heading = page.current?.querySelector("h1");
      if (heading) {
        heading.tabIndex = -1;
        heading.focus();
      }
    });
  }
  return (
    <div ref={page} data-rai-density={density}>
      {step === steps.length ? (
        <ProjectDashboard
          workspace={name.trim()}
          onSetup={() => {
            setName("");
            setDensity("default");
            move(0);
          }}
        />
      ) : (
        <BaseLayout
          header={
            <>
              <strong>RAI</strong>
              <span className="rai-metadata">WORKSPACE SETUP</span>
            </>
          }
          pageLayout={
            <Container className="rai-template rai-setup">
              <Stack gap={6}>
                <Progress
                  label={`Step ${step + 1} of ${steps.length}`}
                  value={Math.round(((step + 1) * 100) / steps.length)}
                />
                <PageHeader
                  title={steps[step]}
                  description="This demo keeps your changes only while the page is open."
                />
                <Card>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      move(step + 1);
                    }}
                  >
                    <Stack gap={6}>
                      {step === 0 && (
                        <FieldRoot>
                          <FieldLabel>Workspace name</FieldLabel>
                          <Input
                            required
                            maxLength={32}
                            pattern=".*\S.*"
                            value={name}
                            onChange={(e) => setName(e.currentTarget.value)}
                            placeholder="Design studio"
                          />
                        </FieldRoot>
                      )}
                      {step === 1 && (
                        <RadioGroup
                          aria-label="Interface density"
                          value={density}
                          onValueChange={setDensity}
                        >
                          {modes.map((mode) => (
                            <label key={mode} htmlFor={mode}>
                              <Radio id={mode} value={mode} /> {mode[0]?.toUpperCase()}
                              {mode.slice(1)}
                            </label>
                          ))}
                        </RadioGroup>
                      )}
                      {step === 2 && (
                        <Stack>
                          <strong>{name.trim()}</strong>
                          <span>Interface density — {density}</span>
                          <span>Your dashboard will open with five sample projects.</span>
                        </Stack>
                      )}
                      <Stack direction="row" wrap>
                        <Button type="submit">{step === 2 ? "Open workspace" : "Continue"}</Button>
                        {step > 0 && (
                          <Button type="button" variant="secondary" onClick={() => move(step - 1)}>
                            Back
                          </Button>
                        )}
                      </Stack>
                    </Stack>
                  </form>
                </Card>
              </Stack>
            </Container>
          }
        />
      )}
    </div>
  );
}
