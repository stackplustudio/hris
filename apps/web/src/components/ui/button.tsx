import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-colors duration-150 ease-standard outline-none select-none focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-danger aria-invalid:outline-2 aria-invalid:outline-danger/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-brand-primary text-white hover:bg-brand-primary-dark shadow-xs",
        outline:
          "border-brand-line bg-brand-surface text-brand-ink hover:bg-brand-surface-alt hover:text-brand-ink-dark",
        secondary:
          "bg-brand-surface-alt text-brand-ink-dark hover:bg-brand-line",
        ghost:
          "hover:bg-brand-surface-alt text-brand-ink hover:text-brand-ink-dark",
        destructive:
          "bg-danger text-white hover:bg-danger-dark shadow-xs",
        link: "text-brand-primary underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        default: "h-10 gap-2 px-4 py-2",
        sm: "h-9 gap-1.5 rounded-md px-3 text-xs",
        xs: "h-7 gap-1 rounded-md px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        lg: "h-11 gap-2.5 px-5 text-sm font-semibold",
        icon: "size-10",
        "icon-sm": "size-9 rounded-md",
        "icon-xs": "size-7 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-lg": "size-11",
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
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
