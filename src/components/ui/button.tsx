import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

// Revio buttons, as in the design (D-33): flat, with the irregular "organic" corners of the design (a pill for the
// round icon buttons), Inter 600 for the usual size and Space Grotesk 600 for the big call to action. Pressing one
// only shrinks it a little. (They were "chunky" 3D buttons before D-33.) Since D-77 the filled ones lift a little with a
// soft glow under the pointer (a springy ease), and every button sends a small ripple when pressed (globals.css,
// `[data-slot="button"]::after`); nothing moves with reduced motion.
const press =
  "hover:-translate-y-0.5 hover:shadow-[0_10px_20px_-8px_color-mix(in_oklab,var(--primary)_60%,transparent)] active:translate-y-0 active:scale-[0.97] disabled:active:scale-100 motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100"

/** The irregular corners of the design's buttons and fields. */
const organic = "[border-radius:26px_18px_24px_20px/20px_26px_18px_24px]"

const buttonVariants = cva(
  `inline-flex shrink-0 items-center justify-center gap-2 text-sm font-semibold whitespace-nowrap transition-[translate,scale,background-color,color,border-color,box-shadow,filter] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 ${organic}`,
  {
    variants: {
      variant: {
        default: `bg-primary text-primary-foreground hover:bg-revio-primary-hover ${press}`,
        destructive: `bg-destructive-solid text-white hover:bg-destructive-solid/90 focus-visible:ring-destructive-solid/30 ${press}`,
        outline: `border bg-card hover:bg-brand-soft hover:text-accent-foreground ${press}`,
        /** The dashed button of the design (« Importer un relevé », « Nouveau scénario »). */
        dashed: `border-2 border-dashed border-primary bg-transparent text-brand-text hover:bg-brand-soft ${press}`,
        secondary: `bg-secondary text-secondary-foreground hover:bg-secondary/70 ${press}`,
        /** Deep Violet (D-27), the dark pill of the design. */
        deep: `bg-revio-deep text-white hover:bg-revio-deep/90 ${press}`,
        /** The violet to magenta gradient of the big buttons of the design. */
        gradient: `bg-[image:var(--revio-cta-gradient)] text-white hover:brightness-110 ${press}`,
        /** Rewards and XP only (the design's lime, dark text). */
        reward: `bg-revio-lime text-revio-midnight hover:bg-revio-lime/85 ${press}`,
        ghost: "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-12 px-5 py-2 has-[>svg]:px-4",
        xs: "h-6 gap-1 rounded-full px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-full px-3 has-[>svg]:px-2.5",
        lg: "h-12 px-6 font-heading text-base has-[>svg]:px-4",
        /** The big buttons of the onboarding, the agenda steps and the Focus screen (52 to 56 px, Space Grotesk). */
        xl: "h-14 px-8 font-heading text-base [&_svg:not([class*='size-'])]:size-5",
        icon: "size-11 rounded-full",
        "icon-xs": "size-6 rounded-full [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 rounded-full",
        "icon-lg": "size-11 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
