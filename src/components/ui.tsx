"use client";
import { startTransition } from "react";
import { useFormStatus } from "react-dom";

// React 19 clears a form after its action finishes, which wipes what the user typed after an error.
// Submitting through onSubmit keeps the fields as they are.
export function keepFormOnSubmit(action: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}

export function SubmitButton({ children, className = "", pendingText = "רגע...", busy }: { children: React.ReactNode; className?: string; pendingText?: string; busy?: boolean }) {
  const status = useFormStatus();
  const pending = busy ?? status.pending;
  return (
    <button
      disabled={pending}
      className={`rounded-xl bg-brand px-5 py-3 font-bold text-white transition hover:bg-brand-dark active:scale-[.98] disabled:opacity-60 ${className}`}
    >
      {pending ? pendingText : children}
    </button>
  );
}
