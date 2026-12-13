import { useLayoutEffect, useRef, useId, type ReactNode } from "react";

/** Use the already approved visible feedback as the accessible dialog name. */
export function ActivitySheet({
  children,
  onDismiss,
}: {
  children: ReactNode;
  onDismiss?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const dismissible = !!onDismiss;
  useLayoutEffect(() => {
    const sheet = ref.current!;
    const copy = sheet.querySelectorAll<HTMLElement>("h2,h3,p");
    const names = Array.from(copy, (node, i) => node.id || (node.id = id + "-" + i));
    if (names[0]) sheet.setAttribute("aria-labelledby", names[0]);
    if (names[1]) sheet.setAttribute("aria-describedby", names.slice(1).join(" "));
    sheet.showModal();
    sheet
      .querySelector<HTMLElement>(dismissible ? "button:not(:disabled)" : "[data-tactile]")
      ?.focus({ preventScroll: true });
    return () => sheet.close();
  }, [id, dismissible]);
  return (
    <dialog
      ref={ref}
      className="brain-dialog activity-sheet"
      onCancel={(e) => {
        e.preventDefault();
        onDismiss?.();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss?.();
      }}
    >
      {children}
    </dialog>
  );
}
