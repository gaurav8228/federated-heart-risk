// Toast: a small paper note in the corner for success / error messages.
// It dismisses itself after a few seconds; the parent owns the message.
import { useEffect } from "react";

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(onClose, 3500);
    return () => clearTimeout(id);
  }, [toast, onClose]);

  if (!toast) return null;
  const kind = toast.kind === "error" ? "toast-error" : "toast-success";
  return <div className={`toast ${kind}`} role="status">{toast.message}</div>;
}
