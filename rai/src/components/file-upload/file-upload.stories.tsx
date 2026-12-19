import type { Meta, StoryObj } from "@storybook/react-vite";
import { FileUpload, Stack, Progress, Card } from "../../index";
import { useState, useEffect } from "react";
const meta = {
  component: FileUpload,
  render: (args) => (
    <Stack>
      <label htmlFor="assets">Choose or drop project files</label>
      <FileUpload id="assets" {...args} />
    </Stack>
  ),
} satisfies Meta<typeof FileUpload>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
export const Multiple: StoryObj<typeof meta> = { args: { multiple: true } };
export const Disabled: StoryObj<typeof meta> = { args: { disabled: true } };
function Preview() {
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File>();
  useEffect(() => {
    if (url) return () => URL.revokeObjectURL(url);
  }, [url]);
  return (
    <Stack>
      <label htmlFor="cover">Choose or drop a cover image (PNG or JPEG)</label>
      <FileUpload
        id="cover"
        accept="image/jpeg,image/png"
        onFilesChange={(files) => {
          setUrl(files[0] ? URL.createObjectURL(files[0]) : "");
          setFile(files[0]);
        }}
      />
      {file && url && (
        <Card>
          <Stack>
            <img
              src={url}
              alt="Cover preview"
              style={{ maxWidth: "100%", maxHeight: "12rem", objectFit: "contain" }}
            />
            <span>{file.name}</span>
            <Progress label="Upload progress (example)" value={65} />
          </Stack>
        </Card>
      )}
    </Stack>
  );
}
export const ImagePreview: StoryObj<typeof meta> = { render: () => <Preview /> };
