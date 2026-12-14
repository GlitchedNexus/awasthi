import { Button, type ButtonProps } from "zai";
import "zai/styles.css";
import { createRoot } from "react-dom/client";

const button: ButtonProps = { variant: "secondary", children: "Continue" };
const root = document.getElementById("root");

if (root) {
  createRoot(root).render(<Button {...button} />);
}
