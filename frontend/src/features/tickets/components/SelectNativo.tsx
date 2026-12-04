import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

/**
 * <select> nativo con el aspecto de Input: en el móvil abre el selector del
 * sistema, que es más cómodo que un desplegable propio.
 */
export const SelectNativo = forwardRef<HTMLSelectElement, ComponentPropsWithoutRef<"select">>(
  function SelectNativo({ className, ...props }, ref) {
    return (
      <select ref={ref}
        className={cn(
          "flex h-10 w-full rounded-md border border-input bg-background px-3 text-base text-foreground shadow-sm",
          "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className,
        )}
        {...props} />
    );
  },
);
