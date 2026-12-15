import { Toast } from "@base-ui/react/toast";
import { Button } from "../button/button";

export type ToastProviderProps = Toast.Provider.Props;
export const useToastManager = Toast.useToastManager;

export function ToastProvider({ children, ...props }: ToastProviderProps) {
  return (
    <Toast.Provider {...props}>
      {children}
      <Notifications />
    </Toast.Provider>
  );
}

function Notifications() {
  const { toasts, close } = useToastManager();
  return (
    <Toast.Portal>
      <Toast.Viewport className="zai-toast-viewport">
        {toasts.map((toast) => (
          <Toast.Root toast={toast} key={toast.id} className="zai-toast">
            <Toast.Content className="zai-toast-content">
              <Toast.Title className="zai-toast-title">{toast.title ?? "Notification"}</Toast.Title>
              {toast.description != null && (
                <Toast.Description className="zai-toast-description">
                  {toast.description}
                </Toast.Description>
              )}
            </Toast.Content>
            {toast.actionProps && (
              <Toast.Action
                render={<Button variant="secondary" size="sm" />}
                onClick={(event) => {
                  if (!event.defaultPrevented) close(toast.id);
                }}
              />
            )}
            <Toast.Close className="zai-toast-close" aria-label="Dismiss notification">
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="m3 3 10 10M13 3 3 13" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </Toast.Close>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
}
