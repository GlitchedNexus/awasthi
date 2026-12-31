// Vite reads example files as text for Storybook's Code panel.
declare module "*?raw" {
  const text: string;
  export default text;
}
