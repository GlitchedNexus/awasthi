export function withClassName(base: string, custom?: string): string;
export function withClassName<State>(
  base: string,
  custom?: string | ((state: State) => string | undefined),
): string | ((state: State) => string);
export function withClassName<State>(
  base: string,
  custom?: string | ((state: State) => string | undefined),
) {
  if (typeof custom === "function") {
    return (state: State) => [base, custom(state)].filter(Boolean).join(" ");
  }

  return custom ? `${base} ${custom}` : base;
}
