import { useLayoutEffect, useRef, useId, type ReactNode } from "react";
export function AnswerSheet({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const el = ref.current!;
    const label = el.querySelector("h3,p");
    if (label) {
      label.id = id;
      el.setAttribute("aria-labelledby", id);
    }
    el.showModal();
    el.querySelector<HTMLButtonElement>("[data-tactile]")?.focus({ preventScroll: true });
    el.scrollTop = 0;
    return () => el.close();
  }, [id]);
  return (
    <dialog
      ref={ref}
      className="activity-sheet brain-dialog"
      onCancel={(e) => {
        e.preventDefault();
        ref.current?.querySelector<HTMLButtonElement>("[data-tactile]")?.click();
      }}
    >
      {children}
    </dialog>
  );
}
