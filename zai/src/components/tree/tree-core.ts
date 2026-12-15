import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

/** Reads the app's data. Zai never assumes a shape for tree items. */
export type TreeAccessors<Item> = {
  getItemId: (item: Item) => string;
  /** Plain text for type-ahead and announcements. */
  getItemLabel: (item: Item) => string;
  /** Loaded children, or undefined while a branch has not loaded. */
  getChildren: (item: Item) => readonly Item[] | undefined;
  /** True for a branch whose children load when it first opens. */
  hasChildren?: (item: Item) => boolean;
};

export type TreeMove = {
  id: string;
  /** The new parent, or null for the top level. */
  parentId: string | null;
  /** The position among the new parent's children once the item has moved. */
  index: number;
};

export type TreeLabels = {
  loading?: string;
  loadError?: string;
  retry?: string;
  announceMove?: (details: {
    item: string;
    parent: string | null;
    position: number;
    count: number;
  }) => string;
};

export type TreeOptions<Item> = TreeAccessors<Item> & {
  items: readonly Item[];
  expandedIds?: readonly string[];
  defaultExpandedIds?: readonly string[];
  onExpandedChange?: (ids: string[]) => void;
  selectionMode?: "none" | "single" | "multiple";
  selectedIds?: readonly string[];
  defaultSelectedIds?: readonly string[];
  onSelectionChange?: (ids: string[]) => void;
  /** Runs on Enter and click, such as opening the item. */
  onItemAction?: (item: Item) => void;
  /** Fetches a branch's children when it first opens. The app adds them to its data. */
  onLoadChildren?: (item: Item) => Promise<void>;
  /** Turns on reordering by drag and by Alt with the arrow keys. The app moves the item. */
  onMove?: (move: TreeMove) => void;
  /** Refuse a move, such as into an item that cannot hold children. */
  canMove?: (item: Item, target: Omit<TreeMove, "id">) => boolean;
  labels?: TreeLabels;
};

export type TreeItemRow<Item> = {
  kind: "item";
  id: string;
  item: Item;
  level: number;
  parentId: string | null;
  posinset: number;
  setsize: number;
  expandable: boolean;
  expanded: boolean;
};

export type TreeStatusRow = {
  kind: "loading" | "error";
  id: string;
  parentId: string;
  level: number;
};

export type TreeRow<Item> = TreeItemRow<Item> | TreeStatusRow;

/** "done" once a load settles, so a branch that came back empty does not load again. */
export type LoadState = "error" | "done";

type Entry<Item> = { item: Item; parentId: string | null; index: number; childIds: string[] };

/** Every loaded item by id, with its parent and position. */
export function indexTree<Item>(items: readonly Item[], accessors: TreeAccessors<Item>) {
  const entries = new Map<string, Entry<Item>>();
  const topIds: string[] = [];
  const visit = (list: readonly Item[], parentId: string | null, ids: string[]) => {
    list.forEach((item, index) => {
      const id = accessors.getItemId(item);
      const childIds: string[] = [];
      entries.set(id, { item, parentId, index, childIds });
      ids.push(id);
      visit(accessors.getChildren(item) ?? [], id, childIds);
    });
  };
  visit(items, null, topIds);
  return { entries, topIds };
}

export function flattenTree<Item>(
  items: readonly Item[],
  accessors: TreeAccessors<Item>,
  expanded: ReadonlySet<string>,
  loadStates: ReadonlyMap<string, LoadState> = new Map(),
) {
  const rows: TreeRow<Item>[] = [];
  const visit = (list: readonly Item[], level: number, parentId: string | null) => {
    list.forEach((item, index) => {
      const id = accessors.getItemId(item);
      const children = accessors.getChildren(item) ?? [];
      const expandable = children.length > 0 || accessors.hasChildren?.(item) === true;
      const isExpanded = expandable && expanded.has(id);
      rows.push({
        kind: "item",
        id,
        item,
        level,
        parentId,
        posinset: index + 1,
        setsize: list.length,
        expandable,
        expanded: isExpanded,
      });
      if (!isExpanded) return;
      // An open branch that has yet to load shows a loading row, or an error row if it failed.
      const state = loadStates.get(id);
      const status = state === "error" ? "error" : !children.length && !state ? "loading" : null;
      if (status && accessors.hasChildren?.(item)) {
        rows.push({ kind: status, id: `${id}\u0000${status}`, parentId: id, level: level + 1 });
      } else visit(children, level + 1, id);
    });
  };
  visit(items, 1, null);
  return rows;
}

function useControllable<Value>(
  value: Value | undefined,
  initial: Value,
  onChange?: (value: Value) => void,
) {
  const [own, setOwn] = useState(initial);
  const current = value ?? own;
  const set = (next: Value) => {
    if (value === undefined) setOwn(next);
    onChange?.(next);
  };
  return [current, set] as const;
}

const defaultAnnounce: NonNullable<TreeLabels["announceMove"]> = ({
  item,
  parent,
  position,
  count,
}) => `Moved ${item} ${parent ? `into ${parent}` : "to the top level"}, ${position} of ${count}`;

type Drop = { targetId: string; position: "before" | "after" | "inside" };

export function useTree<Item>(options: TreeOptions<Item>) {
  const {
    items,
    getItemId,
    getItemLabel,
    getChildren,
    hasChildren,
    selectionMode = "none",
    onItemAction,
    onLoadChildren,
    onMove,
    canMove,
    labels,
  } = options;
  const accessors = { getItemId, getItemLabel, getChildren, hasChildren };
  const [expandedIds, setExpandedIds] = useControllable<readonly string[]>(
    options.expandedIds,
    options.defaultExpandedIds ?? [],
    options.onExpandedChange as ((ids: readonly string[]) => void) | undefined,
  );
  const [selectedIds, setSelectedIds] = useControllable<readonly string[]>(
    options.selectedIds,
    options.defaultSelectedIds ?? [],
    options.onSelectionChange as ((ids: readonly string[]) => void) | undefined,
  );
  const [loadStates, setLoadStates] = useState<ReadonlyMap<string, LoadState>>(new Map());
  const requested = useRef(new Set<string>());
  const [focusId, setFocusId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [drag, setDrag] = useState<{ id: string; drop: Drop | null } | null>(null);
  const elements = useRef(new Map<string, HTMLElement>());
  const moveFocus = useRef(false);
  const typeahead = useRef({ text: "", time: 0 });
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const expanded = new Set(expandedIds);
  const selected = new Set(selectedIds);
  const { entries, topIds } = indexTree(items, accessors);
  const rows = flattenTree(items, accessors, expanded, loadStates);
  const focusable = rows.filter((row) => row.kind !== "loading");

  // Focus stays on the chosen row, or its nearest visible ancestor once a branch collapses.
  let activeId = focusId;
  while (activeId && !rows.some((row) => row.id === activeId)) {
    activeId = activeId.includes("\u0000")
      ? activeId.split("\u0000")[0]!
      : (entries.get(activeId)?.parentId ?? null);
  }
  const tabId =
    activeId ??
    focusable.find((row) => row.kind === "item" && selected.has(row.id))?.id ??
    focusable[0]?.id ??
    null;

  useEffect(() => {
    if (!moveFocus.current || !tabId) return;
    moveFocus.current = false;
    const element = elements.current.get(tabId);
    element?.focus({ preventScroll: true });
    element?.scrollIntoView?.({ block: "nearest" });
  }, [tabId]);

  function focus(id: string) {
    moveFocus.current = true;
    setFocusId(id);
  }

  // Open branches that still need their children load once each. State changes happen when
  // the request settles, never during render.
  const pending = rows.flatMap((row) => (row.kind === "loading" ? [row.parentId] : []));
  useEffect(() => {
    if (!onLoadChildren) return;
    for (const id of pending) {
      const entry = entries.get(id);
      if (!entry || requested.current.has(id)) continue;
      requested.current.add(id);
      const settle = (state: LoadState) => () => {
        requested.current.delete(id);
        setLoadStates((states) => new Map(states).set(id, state));
      };
      onLoadChildren(entry.item).then(settle("done"), settle("error"));
    }
  });

  function setExpanded(id: string, open: boolean) {
    if (!entries.has(id) || open === expanded.has(id)) return;
    setExpandedIds(open ? [...expandedIds, id] : expandedIds.filter((other) => other !== id));
  }

  function retry(statusId: string) {
    const id = statusId.split("\u0000")[0]!;
    setLoadStates((states) => {
      const next = new Map(states);
      next.delete(id);
      return next;
    });
  }

  const descendants = (id: string): string[] =>
    (entries.get(id)?.childIds ?? []).flatMap((child) => [child, ...descendants(child)]);

  /** "mixed" when only some loaded descendants are selected. */
  function checkedState(id: string): boolean | "mixed" {
    const below = descendants(id);
    if (!below.length) return selected.has(id);
    const count = below.filter((child) => selected.has(child)).length;
    if (count === below.length && selected.has(id)) return true;
    return count || selected.has(id) ? "mixed" : false;
  }

  function toggleSelected(id: string) {
    if (selectionMode === "single") {
      setSelectedIds([id]);
      return;
    }
    if (selectionMode !== "multiple") return;
    const ids = [id, ...descendants(id)];
    const next = new Set(selected);
    const on = checkedState(id) !== true;
    for (const each of ids) {
      if (on) next.add(each);
      else next.delete(each);
    }
    setSelectedIds([...next]);
  }

  function activate(row: TreeRow<Item>) {
    if (row.kind === "error") retry(row.id);
    else if (row.kind === "item") onItemAction?.(row.item);
  }

  // Moving items.
  function siblingsOf(parentId: string | null) {
    return parentId == null ? topIds : (entries.get(parentId)?.childIds ?? []);
  }
  function isInside(id: string, ancestorId: string | null) {
    for (let current = ancestorId; current; current = entries.get(current)?.parentId ?? null) {
      if (current === id) return true;
    }
    return false;
  }
  function allowed(move: TreeMove) {
    const entry = entries.get(move.id);
    if (!entry || !onMove || isInside(move.id, move.parentId)) return false;
    if (entry.parentId === move.parentId && entry.index === move.index) return false;
    return canMove?.(entry.item, { parentId: move.parentId, index: move.index }) ?? true;
  }
  function commit(move: TreeMove) {
    if (!allowed(move)) return false;
    const entry = entries.get(move.id)!;
    const count = siblingsOf(move.parentId).length + (entry.parentId === move.parentId ? 0 : 1);
    const parent = move.parentId ? entries.get(move.parentId) : undefined;
    onMove?.(move);
    if (move.parentId && !expanded.has(move.parentId)) {
      setExpandedIds([...expandedIds, move.parentId]);
    }
    setAnnouncement(
      (labels?.announceMove ?? defaultAnnounce)({
        item: getItemLabel(entry.item),
        parent: parent ? getItemLabel(parent.item) : null,
        position: move.index + 1,
        count,
      }),
    );
    focus(move.id);
    return true;
  }
  /** The move a drop describes, with the index counted after the item leaves its place. */
  function moveFor(id: string, drop: Drop): TreeMove | null {
    const source = entries.get(id);
    const target = entries.get(drop.targetId);
    if (!source || !target) return null;
    if (drop.position === "inside") {
      const children = target.childIds.filter((child) => child !== id);
      return { id, parentId: drop.targetId, index: children.length };
    }
    let index = target.index + (drop.position === "after" ? 1 : 0);
    if (source.parentId === target.parentId && source.index < index) index -= 1;
    return { id, parentId: target.parentId, index };
  }

  function keyboardMove(id: string, key: string) {
    const entry = entries.get(id);
    if (!entry) return false;
    const siblings = siblingsOf(entry.parentId);
    if (key === "ArrowUp" && entry.index > 0) {
      return commit({ id, parentId: entry.parentId, index: entry.index - 1 });
    }
    if (key === "ArrowDown" && entry.index < siblings.length - 1) {
      return commit({ id, parentId: entry.parentId, index: entry.index + 1 });
    }
    if (key === "ArrowRight") {
      const previous = siblings[entry.index - 1];
      if (!previous) return false;
      return commit({ id, parentId: previous, index: entries.get(previous)?.childIds.length ?? 0 });
    }
    if (key === "ArrowLeft" && entry.parentId) {
      const parent = entries.get(entry.parentId)!;
      return commit({ id, parentId: parent.parentId, index: parent.index + 1 });
    }
    return false;
  }

  function onKeyDown(event: KeyboardEvent) {
    const index = focusable.findIndex((row) => row.id === tabId);
    const row = focusable[index];
    if (!row) return;
    const item = row.kind === "item" ? row : undefined;
    const go = (target: TreeRow<Item> | undefined) => target && focus(target.id);
    if (event.altKey && item && onMove) {
      if (keyboardMove(item.id, event.key)) event.preventDefault();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    let handled = true;
    switch (event.key) {
      case "ArrowDown":
        go(focusable[index + 1]);
        break;
      case "ArrowUp":
        go(focusable[index - 1]);
        break;
      case "Home":
        go(focusable[0]);
        break;
      case "End":
        go(focusable[focusable.length - 1]);
        break;
      case "ArrowRight":
        if (item?.expandable && !item.expanded) setExpanded(item.id, true);
        else if (item?.expanded) go(focusable[index + 1]);
        break;
      case "ArrowLeft":
        if (item?.expanded) setExpanded(item.id, false);
        else if (row.parentId) focus(row.parentId);
        break;
      case "Enter":
        activate(row);
        break;
      case " ":
        if (item) toggleSelected(item.id);
        break;
      case "*": {
        const ids = rows
          .filter(
            (other) => other.kind === "item" && other.parentId === row.parentId && other.expandable,
          )
          .map((other) => other.id);
        setExpandedIds([...new Set([...expandedIds, ...ids])]);
        break;
      }
      default:
        handled = false;
        if (event.key.length === 1 && event.key !== " ") {
          const now = Date.now();
          const state = typeahead.current;
          state.text = (now - state.time < 500 ? state.text : "") + event.key.toLowerCase();
          state.time = now;
          const ordered = [...focusable.slice(index + 1), ...focusable.slice(0, index + 1)];
          const startAt = state.text.length > 1 ? [row, ...ordered] : ordered;
          const match = startAt.find(
            (other) =>
              other.kind === "item" &&
              getItemLabel(other.item).toLowerCase().startsWith(state.text),
          );
          if (match) go(match);
          handled = true;
        }
    }
    if (handled) event.preventDefault();
  }

  // Pointer reordering: a grip starts the drag; rows under the pointer become drop targets.
  function dropAt(clientY: number): Drop | null {
    for (const row of rows) {
      if (row.kind !== "item") continue;
      const box = elements.current.get(row.id)?.getBoundingClientRect();
      if (!box || clientY < box.top || clientY >= box.bottom) continue;
      const offset = (clientY - box.top) / Math.max(box.height, 1);
      const position = offset < 0.25 ? "before" : offset > 0.75 ? "after" : "inside";
      return { targetId: row.id, position };
    }
    return null;
  }

  function gripProps(id: string) {
    if (!onMove) return undefined;
    return {
      onPointerDown(event: ReactPointerEvent<HTMLElement>) {
        if (event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        setDrag({ id, drop: null });
        focus(id);
      },
      onPointerMove(event: ReactPointerEvent<HTMLElement>) {
        if (!drag) return;
        const found = dropAt(event.clientY);
        const move = found && moveFor(drag.id, found);
        const drop = move && allowed(move) ? found : null;
        if (drop?.targetId !== drag.drop?.targetId || drop?.position !== drag.drop?.position) {
          clearTimeout(hoverTimer.current);
          if (drop?.position === "inside" && !expanded.has(drop.targetId)) {
            hoverTimer.current = setTimeout(() => setExpanded(drop.targetId, true), 600);
          }
          setDrag({ id: drag.id, drop });
        }
        const scroller = event.currentTarget.closest<HTMLElement>("[data-zai-tree-scroll]");
        if (scroller) {
          const box = scroller.getBoundingClientRect();
          if (event.clientY < box.top + 24) scroller.scrollBy(0, -12);
          else if (event.clientY > box.bottom - 24) scroller.scrollBy(0, 12);
        }
      },
      onPointerUp() {
        clearTimeout(hoverTimer.current);
        const move = drag?.drop ? moveFor(drag.id, drag.drop) : null;
        setDrag(null);
        if (move) commit(move);
      },
      onPointerCancel() {
        clearTimeout(hoverTimer.current);
        setDrag(null);
      },
      onKeyDown(event: KeyboardEvent) {
        if (event.key === "Escape") setDrag(null);
      },
    };
  }

  useEffect(() => {
    if (!drag) return;
    const cancel = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setDrag(null);
    };
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, [drag]);

  /** The roving tab stop: the focused row takes 0, other rows -1, loading rows none. */
  const tabIndexOf = (row: TreeRow<Item>) =>
    row.kind === "loading" ? undefined : row.id === tabId ? 0 : -1;

  function rowProps(row: TreeRow<Item>) {
    return {
      ref: (element: HTMLElement | null) => {
        if (element) elements.current.set(row.id, element);
        else elements.current.delete(row.id);
      },
      "aria-level": row.level,
      onFocus: () => setFocusId(row.id),
      "data-drop": drag?.drop?.targetId === row.id ? drag.drop.position : undefined,
      "data-dragging": drag?.id === row.id || undefined,
    };
  }

  return {
    rows,
    tabId,
    activeId,
    expanded,
    selected,
    selectionMode,
    /** True while a branch's children are loading. */
    isLoading: (id: string) => pending.includes(id),
    announcement,
    dragging: drag != null,
    labels: {
      loading: labels?.loading ?? "Loading…",
      loadError: labels?.loadError ?? "Couldn't load these items.",
      retry: labels?.retry ?? "Retry",
    },
    onKeyDown,
    tabIndexOf,
    rowProps,
    gripProps,
    focus,
    setExpanded,
    toggleSelected,
    checkedState,
    activate,
    reorderable: onMove != null,
  };
}

export type TreeState<Item> = ReturnType<typeof useTree<Item>>;
