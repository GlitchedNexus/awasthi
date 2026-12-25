import type { ReactNode } from "react";

export type BaseLayoutProps = {
  header: ReactNode;
  sidebar?: ReactNode;
  sidebarId?: string;
  sidebarOpen?: boolean;
  onSidebarDismiss?: () => void;
  pageLayout: ReactNode;
};

export function BaseLayout({
  header,
  sidebar,
  sidebarId,
  sidebarOpen = true,
  onSidebarDismiss,
  pageLayout,
}: BaseLayoutProps) {
  const open = sidebar != null && sidebarOpen;
  return (
    <div className="rai-layout" data-open={open}>
      <header className="rai-layout-header">{header}</header>
      <div className="rai-layout-body">
        {sidebar != null && (
          <div className="rai-layout-sidebar" id={sidebarId} inert={!open} aria-hidden={!open}>
            {open && onSidebarDismiss && (
              <button
                type="button"
                aria-hidden="true"
                tabIndex={-1}
                className="rai-layout-backdrop"
                onClick={onSidebarDismiss}
              />
            )}
            <div className="rai-layout-drawer">{sidebar}</div>
          </div>
        )}
        <main className="rai-layout-page" inert={open && !!onSidebarDismiss}>
          {pageLayout}
        </main>
      </div>
    </div>
  );
}
