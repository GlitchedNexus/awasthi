import type { Meta, StoryObj } from "@storybook/react-vite";
import { RadioIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import {
  AccordionItem,
  AccordionPanel,
  AccordionRoot,
  AccordionTrigger,
  Banner,
  Button,
  Container,
  FieldLabel,
  FieldRoot,
  Icon,
  MultiSelect,
  Stack,
  Stepper,
  Text,
} from "../../index";

const channels = [
  { value: "web", label: "Web" },
  { value: "mobile", label: "Mobile" },
  { value: "print", label: "Print", disabled: true },
];
const steps = ["Channels", "Review"];

function ChannelSetup() {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState(true);
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  const previous = useRef(current);
  useLayoutEffect(() => {
    if (previous.current !== current) heading.current?.focus();
    previous.current = current;
  }, [current]);

  return (
    <Container>
      <Stack gap={6}>
        <Stepper
          aria-label="Publication setup"
          steps={steps}
          current={current}
          onStepChange={setCurrent}
        />
        <Text as="h1" variant="heading" ref={heading} tabIndex={-1}>
          {current === 0 ? "Choose channels" : "Review channels"}
        </Text>
        {current === 0 ? (
          <>
            {notice && (
              <Banner
                action={
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setSelected(channels.filter((c) => !c.disabled).map((c) => c.value))
                    }
                  >
                    Select available channels
                  </Button>
                }
                dismissLabel="Dismiss channel notice"
                onDismiss={() => {
                  setNotice(false);
                  trigger.current?.focus();
                }}
              >
                Print is unavailable for this workspace.
              </Banner>
            )}
            <FieldRoot>
              <FieldLabel>Publishing channels</FieldLabel>
              <MultiSelect
                triggerProps={{ ref: trigger }}
                options={channels}
                value={selected}
                onValueChange={setSelected}
              />
            </FieldRoot>
            <AccordionRoot>
              <AccordionItem value="delivery">
                <AccordionTrigger headingLevel={2}>
                  <span>
                    <Icon icon={RadioIcon} /> Where will updates appear?
                  </span>
                </AccordionTrigger>
                <AccordionPanel>
                  Web updates appear on the project site. Mobile updates appear in the app.
                </AccordionPanel>
              </AccordionItem>
            </AccordionRoot>
            <Button disabled={!selected.length} onClick={() => setCurrent(1)}>
              Review selection
            </Button>
          </>
        ) : (
          <Text as="p">
            {channels
              .filter((c) => selected.includes(c.value))
              .map((c) => c.label)
              .join(", ")}
          </Text>
        )}
      </Stack>
    </Container>
  );
}

export default { title: "Patterns/Channel setup", component: ChannelSetup } satisfies Meta<
  typeof ChannelSetup
>;
export const Overview: StoryObj<typeof ChannelSetup> = {};
