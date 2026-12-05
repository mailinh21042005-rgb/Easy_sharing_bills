import type { HTMLAttributes } from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "sakuga-toggle": HTMLAttributes<HTMLElement> & {
        checked?: boolean;
        disabled?: boolean;
        label: string;
        name: string;
      };
    }
  }
}
