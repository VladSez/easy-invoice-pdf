import { cn } from "@/lib/utils";

/** A Santa hat with its tip drooping to the right. Defaults to 16px; pass a size class to change it. */
export function SantaHat({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-testid="santa-hat"
      className={cn("size-4", className)}
    >
      <path
        d="M4.5 16C5 9.5 8.5 4 13.5 4C17.5 4 19.5 7 20.5 12.5L18.2 13C17.6 10.6 16.8 9.6 16 9.6C15 9.6 15.5 12.5 16.5 16Z"
        className="fill-red-500"
      />
      <path
        d="M13.5 4C11 4.8 9 8.5 8.6 16H6.2C6.8 10 9.5 5 13.5 4Z"
        className="fill-red-700"
      />
      <path
        d="M16 9.6C15 9.6 15.5 12.5 16.5 16H18.6L18.2 13C17.6 10.6 16.8 9.6 16 9.6Z"
        className="fill-red-700"
      />
      <circle cx="19.6" cy="14.4" r="2.6" className="fill-white" />
      <rect
        x="2.5"
        y="15.2"
        width="16"
        height="4.8"
        rx="2.4"
        className="fill-white"
      />
    </svg>
  );
}
