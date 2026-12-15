import type { ReactNode } from "react";

export type BaseLayoutProps = {
  header: ReactNode;
  sidebar?: ReactNode;
  sidebarId?: string;
  sidebarOpen?: boolean;
  pageLayout: ReactNode;
};

export function BaseLayout({
  header,
  sidebar,
  sidebarId,
  sidebarOpen = true,
  pageLayout,
}: BaseLayoutProps) {
  const open = sidebar != null && sidebarOpen;
  return (
    <div className="zai-layout" data-open={open}>
      <header className="zai-layout-header">{header}</header>
      <div className="zai-layout-body">
        {sidebar != null && (
          <div className="zai-layout-sidebar" id={sidebarId} inert={!open} aria-hidden={!open}>
            <div className="zai-layout-drawer">{sidebar}</div>
          </div>
        )}
        <main className="zai-layout-page">{pageLayout}</main>
      </div>
    </div>
  );
}
