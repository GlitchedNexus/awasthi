import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test, vi } from "vite-plus/test";
import { TreeList, type TreeListProps } from "../../index";
import {
  fileAccessors,
  files,
  moveNode,
  withChildren,
  type FileNode,
} from "../../internal/tree/story-data";

type Props = Partial<TreeListProps<FileNode>>;

function Files(props: Props) {
  const [items, setItems] = useState(files);
  return (
    <TreeList
      aria-label="Files"
      items={items}
      {...fileAccessors}
      onMove={(move) => setItems((current) => moveNode(current, move))}
      {...props}
    />
  );
}

const item = (name: string) => screen.getByRole("treeitem", { name: new RegExp(`^${name}`) });
const visible = () => screen.getAllByRole("treeitem").map((row) => row.textContent);

test("arrow keys move, open and close branches in one tab stop", async () => {
  const user = userEvent.setup();
  render(<Files />);
  await user.tab();
  expect(item("Documents")).toHaveFocus();
  expect(item("Documents")).toHaveAttribute("aria-expanded", "false");
  expect(visible()).toEqual(["Documents", "Photos", "Archive", "README.md"]);

  await user.keyboard("{ArrowRight}");
  expect(item("Documents")).toHaveAttribute("aria-expanded", "true");
  expect(item("CV.pdf")).toHaveAttribute("aria-level", "2");
  await user.keyboard("{ArrowRight}");
  expect(item("CV.pdf")).toHaveFocus();
  await user.keyboard("{ArrowLeft}");
  expect(item("Documents")).toHaveFocus();
  await user.keyboard("{ArrowLeft}");
  expect(screen.queryByRole("treeitem", { name: "CV.pdf" })).not.toBeInTheDocument();
  await user.keyboard("{End}");
  expect(item("README.md")).toHaveFocus();
  await user.keyboard("{Home}");
  expect(item("Documents")).toHaveFocus();
  await user.tab();
  expect(document.body).toHaveFocus();
});

test("typing jumps to a matching name, and * opens every sibling branch", async () => {
  const user = userEvent.setup();
  render(<Files />);
  await user.tab();
  await user.keyboard("p");
  expect(item("Photos")).toHaveFocus();
  await user.keyboard("*");
  expect(item("Documents")).toHaveAttribute("aria-expanded", "true");
  expect(item("Photos")).toHaveAttribute("aria-expanded", "true");
});

test("Enter runs the item's action and Space selects it", async () => {
  const user = userEvent.setup();
  const onItemAction = vi.fn();
  render(<Files selectionMode="single" onItemAction={onItemAction} />);
  await user.tab();
  await user.keyboard("{End}{Enter}");
  expect(onItemAction).toHaveBeenCalledWith(expect.objectContaining({ id: "readme" }));
  await user.keyboard(" ");
  expect(item("README.md")).toHaveAttribute("aria-selected", "true");
  expect(item("Documents")).toHaveAttribute("aria-selected", "false");
});

test("checking a folder checks its loaded contents, and a partial folder shows mixed", async () => {
  const user = userEvent.setup();
  render(<Files selectionMode="multiple" defaultExpandedIds={["documents"]} />);
  expect(screen.getByRole("tree")).toHaveAttribute("aria-multiselectable", "true");
  await user.tab();
  await user.keyboard(" ");
  for (const name of ["Documents", "CV.pdf", "Notes.txt", "Taxes"]) {
    expect(item(name)).toHaveAttribute("aria-checked", "true");
  }
  await user.keyboard("{ArrowDown} ");
  expect(item("CV.pdf")).toHaveAttribute("aria-checked", "false");
  expect(item("Documents")).toHaveAttribute("aria-checked", "mixed");
});

test("a folder loads its contents when it first opens, and a failed load can retry", async () => {
  const user = userEvent.setup();
  let fail = true;
  function Lazy() {
    const [items, setItems] = useState(files);
    return (
      <TreeList
        aria-label="Files"
        items={items}
        {...fileAccessors}
        onLoadChildren={async (node) => {
          await Promise.resolve();
          if (fail) throw new Error("Offline");
          setItems((current) =>
            withChildren(current, node.id, [{ id: "old", name: "Old.zip", kind: "file" }]),
          );
        }}
      />
    );
  }
  render(<Lazy />);
  await user.tab();
  await user.keyboard("a");
  expect(item("Archive")).toHaveAttribute("aria-expanded", "false");
  await user.keyboard("{ArrowRight}");
  expect(await screen.findByText("Couldn't load these items.")).toBeVisible();

  fail = false;
  await user.keyboard("{ArrowDown}");
  expect(screen.getByRole("treeitem", { name: /Couldn't load/ })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(await screen.findByRole("treeitem", { name: "Old.zip" })).toHaveAttribute(
    "aria-level",
    "2",
  );
});

test("Alt with the arrow keys moves an item and announces where it went", async () => {
  const user = userEvent.setup();
  render(<Files />);
  await user.tab();
  await user.keyboard("{End}{Alt>}{ArrowUp}{/Alt}");
  expect(visible()).toEqual(["Documents", "Photos", "README.md", "Archive"]);
  expect(item("README.md")).toHaveFocus();
  expect(screen.getByText("Moved README.md to the top level, 3 of 4")).toBeInTheDocument();

  await user.keyboard("{Alt>}{ArrowUp}{ArrowRight}{/Alt}");
  expect(item("README.md")).toHaveAttribute("aria-level", "2");
  expect(screen.getByText("Moved README.md into Documents, 4 of 4")).toBeInTheDocument();

  await user.keyboard("{Alt>}{ArrowLeft}{/Alt}");
  expect(item("README.md")).toHaveAttribute("aria-level", "1");
  expect(item("README.md")).toHaveAttribute("aria-posinset", "2");
  expect(screen.getByText("Moved README.md to the top level, 2 of 4")).toBeInTheDocument();
});

const stackRows = () =>
  screen.getAllByRole("treeitem").forEach((row, index) => {
    row.getBoundingClientRect = () =>
      ({ top: index * 32, bottom: index * 32 + 32, height: 32, left: 0, right: 300 }) as DOMRect;
  });

test("a folder cannot be dropped inside its own contents", () => {
  const onMove = vi.fn();
  render(<Files onMove={onMove} defaultExpandedIds={["documents"]} />);
  stackRows();
  const grip = item("Documents").querySelector(".rai-tree-grip")!;
  fireEvent.pointerDown(grip, { button: 0, pointerId: 1, clientY: 16 });
  // Rows: Documents, CV.pdf, Notes.txt, Taxes. The middle of Taxes would drop inside it.
  fireEvent.pointerMove(grip, { pointerId: 1, clientY: 112 });
  expect(item("Taxes")).not.toHaveAttribute("data-drop");
  fireEvent.pointerUp(grip, { pointerId: 1, clientY: 112 });
  expect(onMove).not.toHaveBeenCalled();
});

test("dragging an item's grip onto a folder moves it inside", () => {
  render(<Files />);
  stackRows();
  const grip = item("README.md").querySelector(".rai-tree-grip")!;
  fireEvent.pointerDown(grip, { button: 0, pointerId: 1, clientY: 100 });
  // The middle of the Photos row drops inside it.
  fireEvent.pointerMove(grip, { pointerId: 1, clientY: 48 });
  expect(item("Photos")).toHaveAttribute("data-drop", "inside");
  act(() => {
    fireEvent.pointerUp(grip, { pointerId: 1, clientY: 48 });
  });
  expect(item("Photos")).toHaveAttribute("aria-expanded", "true");
  expect(item("README.md")).toHaveAttribute("aria-level", "2");
  expect(screen.getByText("Moved README.md into Photos, 3 of 3")).toBeInTheDocument();
});

test("a branch that starts open loads its contents straight away", async () => {
  const onLoadChildren = vi.fn(() => Promise.reject(new Error("Offline")));
  render(
    <TreeList
      aria-label="Files"
      items={files}
      {...fileAccessors}
      defaultExpandedIds={["archive"]}
      onLoadChildren={onLoadChildren}
    />,
  );
  expect(screen.getByText("Loading…")).toBeInTheDocument();
  expect(item("Archive")).toHaveAttribute("aria-busy", "true");
  expect(await screen.findByText("Couldn't load these items.")).toBeVisible();
  expect(onLoadChildren).toHaveBeenCalledTimes(1);
});
