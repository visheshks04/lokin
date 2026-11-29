import type { SVGProps } from "react";

export function Logo({
  width = 20,
  height = 20,
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={width}
      height={height}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M79.4 37.5 A32 32 0 1 1 62.5 20.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <circle cx="56" cy="44" r="8" fill="currentColor" />
    </svg>
  );
}
