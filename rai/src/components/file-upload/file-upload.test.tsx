import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import userEvent from "@testing-library/user-event";
import { FileUpload } from "../../index";
import { vi } from "vite-plus/test";
test("multiple selection reports files and preserves the native input", async () => {
  const user = userEvent.setup();
  const changed = vi.fn();
  render(
    <label htmlFor="assets">
      Assets
      <FileUpload id="assets" multiple onFilesChange={changed} />
    </label>,
  );
  const files = [new File(["a"], "logo.svg"), new File(["b"], "guide.pdf")];
  const input = screen.getByLabelText<HTMLInputElement>("Assets");
  await user.upload(input, files);
  expect(changed).toHaveBeenCalledWith(files);
  expect(input.files).toHaveLength(2);
});
test("disabled uploads cannot select files", async () => {
  const user = userEvent.setup();
  const changed = vi.fn();
  render(<FileUpload aria-label="Cover" disabled onFilesChange={changed} />);
  await user.upload(screen.getByLabelText("Cover"), new File(["a"], "cover.png"));
  expect(changed).not.toHaveBeenCalled();
});
