"use client";

import type { ReactNode } from "react";

export function ConfirmSubmit({ message, className, children }: { message: string; className?: string; children: ReactNode }) {
  return (
    <button className={className} type="submit" onClick={(event) => { if (!window.confirm(message)) event.preventDefault(); }}>
      {children}
    </button>
  );
}
