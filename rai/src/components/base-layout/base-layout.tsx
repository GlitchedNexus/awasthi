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
    <div className="rai-layout" data-open={open}>
      <header className="rai-layout-header">{header}</header>
      <div className="rai-layout-body">
        {sidebar != null && (
          <div className="rai-layout-sidebar" id={sidebarId} inert={!open} aria-hidden={!open}>
            <div className="rai-layout-drawer">{sidebar}</div>
          </div>
        )}
        <main className="rai-layout-page">{pageLayout}</main>
      </div>
    </div>
  );
}
