export function withClassName<State>(
  base: string,
  custom?: string | ((state: State) => string | undefined),
) {
  if (typeof custom === "function") {
    return (state: State) => [base, custom(state)].filter(Boolean).join(" ");
  }

  return custom ? `${base} ${custom}` : base;
}
