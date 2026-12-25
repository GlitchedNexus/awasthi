import { Fragment, useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ChevronDownIcon, ChevronRightIcon, MenuIcon, XIcon } from "lucide-react";
import { Sidebar } from "../sidebar/sidebar";
import { BaseLayout } from "../base-layout/base-layout";
import { Icon } from "../icon/icon";
import { TabsRoot, TabsList, TabsTab, TabsPanel } from "../tabs/tabs";

export type NavigationTab = { id: string; label: string; pageLayout: ReactNode };
export type NavigationPage = {
  id: string;
  label: string;
  group?: string;
  pageLayout?: ReactNode;
  tabs?: readonly NavigationTab[];
};

export type NavigationShellProps = {
  logo: ReactNode;
  pages: readonly NavigationPage[];
  collapsedGroups?: readonly string[];
  onCollapsedGroupsChange?: (groups: string[]) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: { openNavigation?: string; closeNavigation?: string; main?: string };
  defaultOpen?: boolean;
  pageId?: string;
  tabId?: string;
  onPageChange?: (pageId: string) => void;
  onTabChange?: (tabId: string) => void;
};

export function NavigationShell({
  logo,
  pages,
  collapsedGroups,
  onCollapsedGroupsChange,
  open: controlledOpen,
  onOpenChange,
  labels,
  defaultOpen = false,
  pageId,
  tabId,
  onPageChange,
  onTabChange,
}: NavigationShellProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;
  function setOpen(next: boolean) {
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  }
  const [selectedPage, setSelectedPage] = useState<string>();
  const [selection, setSelection] = useState<{ page: string; tab: string }>();
  const [internalGroups, setInternalGroups] = useState<string[]>([]);
  const collapsed = collapsedGroups ?? internalGroups;
  function toggleGroup(group: string) {
    const next = collapsed.includes(group)
      ? collapsed.filter((name) => name !== group)
      : [...collapsed, group];
    if (collapsedGroups === undefined) setInternalGroups(next);
    onCollapsedGroupsChange?.(next);
  }
  const sidebarId = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open || !nav.current) return;
    const current = nav.current.querySelector<HTMLButtonElement>('button[aria-current="page"]');
    (current ?? nav.current.querySelector("button"))?.focus();
  }, [open]);
  const page = pages.find((item) => item.id === (pageId ?? selectedPage)) ?? pages[0];
  const tabs = page?.tabs ?? [];
  const selectedTab =
    tabId ?? (selection && selection.page === page?.id ? selection.tab : undefined);
  const activeTab = tabs.find((tab) => tab.id === selectedTab) ?? tabs[0];

  function close() {
    setOpen(false);
    toggle.current?.focus();
  }

  function selectPage(id: string) {
    if (id !== page?.id) {
      setSelectedPage(id);
      setSelection(undefined);
      onPageChange?.(id);
    }
  }

  return (
    <TabsRoot
      className="rai-shell"
      onKeyDown={(event) => {
        if (open && event.key === "Escape" && !event.defaultPrevented) close();
      }}
      onClick={(event) => {
        if (
          open &&
          event.target instanceof Element &&
          event.target.closest(".rai-layout-header") &&
          !toggle.current?.contains(event.target)
        )
          setOpen(false);
      }}
      value={activeTab?.id ?? null}
      onValueChange={(value) => {
        if (page && typeof value === "string") {
          setSelection({ page: page.id, tab: value });
          onTabChange?.(value);
        }
      }}
    >
      <BaseLayout
        sidebarId={sidebarId}
        sidebarOpen={open}
        onSidebarDismiss={close}
        header={
          <>
            <div className="rai-shell-brand">
              <button
                type="button"
                ref={toggle}
                className="rai-shell-toggle"
                aria-label={
                  open
                    ? (labels?.closeNavigation ?? "Close navigation")
                    : (labels?.openNavigation ?? "Open navigation")
                }
                aria-expanded={open}
                aria-controls={sidebarId}
                onClick={() => setOpen(!open)}
              >
                <Icon icon={open ? XIcon : MenuIcon} />
              </button>
              <div className="rai-shell-logo">{logo}</div>
            </div>
            {activeTab && (
              <TabsList key={page?.id} aria-label={page?.label} activateOnFocus>
                {tabs.map((tab) => (
                  <TabsTab key={tab.id} value={tab.id}>
                    {tab.label}
                  </TabsTab>
                ))}
              </TabsList>
            )}
          </>
        }
        sidebar={
          <Sidebar ref={nav} aria-label={labels?.main ?? "Main"} className="rai-shell-nav">
            {pages.map((item, index) => {
              const group = item.group;
              const hidden = group ? collapsed.includes(group) : false;
              return (
                <Fragment key={item.id}>
                  {group && pages[index - 1]?.group !== group && (
                    <button
                      type="button"
                      aria-expanded={!hidden}
                      onClick={() => toggleGroup(group)}
                    >
                      <Icon
                        icon={hidden ? ChevronRightIcon : ChevronDownIcon}
                        directional={hidden}
                      />{" "}
                      {group}
                    </button>
                  )}
                  {!hidden && (
                    <button
                      className={group ? "rai-shell-child" : undefined}
                      type="button"
                      aria-current={item.id === page?.id ? "page" : undefined}
                      onClick={() => selectPage(item.id)}
                    >
                      {item.label}
                    </button>
                  )}
                </Fragment>
              );
            })}
          </Sidebar>
        }
        pageLayout={
          activeTab ? (
            <Fragment key={page?.id}>
              {tabs.map((tab) => (
                <TabsPanel key={tab.id} value={tab.id}>
                  {tab.pageLayout}
                </TabsPanel>
              ))}
            </Fragment>
          ) : (
            <div key={page?.id}>{page?.pageLayout}</div>
          )
        }
      />
    </TabsRoot>
  );
}
