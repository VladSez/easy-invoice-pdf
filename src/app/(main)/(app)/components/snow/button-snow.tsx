/**
 * Snow falling and settling inside a dark, pill-shaped button. It goes inside the button,
 * behind the label, so the button must be `relative isolate overflow-hidden`.
 */
export function ButtonSnow({
  isFalling,
}: {
  /** Without it, only the settled snow shows. */
  isFalling: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      data-testid="button-snow"
      className="pointer-events-none absolute inset-0 -z-10"
    >
      {/* No Reduced Motion fallback, as there is no snow then */}
      {isFalling
        ? FLAKES.map((flake) => {
            return (
              <span
                key={flake.animationDelay}
                data-testid="button-flake"
                className="absolute top-0 animate-button-snow-fall rounded-full bg-white"
                style={flake}
              />
            );
          })
        : null}
      {/* The drift: stretched to the button's width, which depends on the label */}
      <svg
        viewBox="0 0 82 8"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-2 w-full"
      >
        <path
          d="M0 4C8 1.4 15 1.6 23 3.4C32 5 39 .8 49 2C58 3.2 63 4.4 70 2.8C75 1.8 79 2 82 3V8H0Z"
          className="fill-white"
        />
        <path
          d="M23 3.4C32 5 39 .8 49 2C44 3 40 5.8 33 6"
          className="fill-sky-100"
        />
      </svg>
      {/* Closes the outline where the white drift meets a white page. Inset, so that the
          button stays as tall as the snow toggle beside it */}
      <span className="absolute inset-0 rounded-full ring-1 ring-inset ring-[#1e3a5f]" />
    </span>
  );
}

/**
 * They keep to the two ends of the button: next to a digit, a flake reads as punctuation.
 * Whole pixels only, as the browser squashes a flake of 1.6px to a sliver. A negative delay
 * starts a flake partway down.
 */
const FLAKES = [
  {
    left: 5,
    width: 2,
    height: 2,
    animationDuration: "3.6s",
    animationDelay: "0s",
  },
  {
    left: 10,
    width: 3,
    height: 3,
    animationDuration: "4.4s",
    animationDelay: "-1.7s",
  },
  {
    right: 6,
    width: 2,
    height: 2,
    animationDuration: "4.7s",
    animationDelay: "-0.8s",
  },
  {
    right: 8,
    width: 2,
    height: 2,
    animationDuration: "3.7s",
    animationDelay: "-2.2s",
  },
];
