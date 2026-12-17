import * as React from "react";
import type { SVGProps } from "react";
const SvgPlayIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg
    width={24}
    height={24}
    fill="currentColor"
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...props}
  >
    <path d="M4.6 2.3c-.3.3-.5.8-.5 1.4v16.6c0 .6.2 1.1.5 1.4l9.3-9.7zm10.5 8.5 2.8-2.9L6.6 1.5c-.5-.3-1-.4-1.3-.2zm0 2.4-9.8 9.5c.4.2.8.1 1.3-.2l11.3-6.4zm4.2-4.5L16.2 12l3.1 3.3 2.7-1.6c.9-.5.9-2.9 0-3.4z" />
  </svg>
);
export default SvgPlayIcon;
