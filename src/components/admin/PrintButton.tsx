"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="h-9 rounded-full border border-line-strong px-4 text-sm hover:border-ink print:hidden"
    >
      Print slip
    </button>
  );
}
