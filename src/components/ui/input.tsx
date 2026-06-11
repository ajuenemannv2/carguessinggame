import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-12 w-full border-6 border-brutal-black bg-brutal-white px-4 py-3 text-base font-bold font-mono uppercase tracking-wider ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-bold file:text-brutal-black placeholder:text-brutal-black placeholder:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brutal-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-gray-200 md:text-sm shadow-brutal-sm",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
