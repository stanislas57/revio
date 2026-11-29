import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The big button of the design: flat, with the design's organic corners, Space Grotesk 600 (D-33; it was a 3D
 * "chunky" button before). A thin wrapper of `Button` (same variants, `xl` size by default), so links work with
 * `asChild`. `reward` is for rewards and XP only (lime); `gradient` is the violet to magenta of the design.
 */
export function ChunkyButton({
  className,
  size = "xl",
  block = false,
  ...props
}: ComponentProps<typeof Button> & { /** Full width (mobile-first forms and steps). */ block?: boolean }) {
  return <Button size={size} className={cn(block && "w-full", className)} {...props} />;
}
