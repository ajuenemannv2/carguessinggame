import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import useSound from "@/hooks/useSound"

// Custom hook to track mouse position relative to the button
function useButtonGlow() {
  const [glow, setGlow] = React.useState({ x: 0, y: 0, active: false })
  const [btnSize, setBtnSize] = React.useState({ width: 0, height: 0 })
  const ref = React.useRef<HTMLButtonElement | null>(null)

  React.useLayoutEffect(() => {
    if (ref.current) {
      const { width, height } = ref.current.getBoundingClientRect()
      setBtnSize({ width, height })
    }
  }, [])

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    setGlow({ x, y, active: true })
  }
  const handleMouseLeave = () => setGlow(g => ({ ...g, active: false }))

  return {
    ref,
    glow,
    btnSize,
    handleMouseMove,
    handleMouseLeave,
  }
}

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 font-orbitron relative overflow-hidden",
  {
    variants: {
      variant: {
        default: "bg-[hsl(var(--neon-blue))] text-[hsl(var(--foreground))] shadow-lg hover:scale-105 focus:scale-105 transition-transform duration-200",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border-2 border-[hsl(var(--neon-blue))] bg-transparent text-[hsl(var(--neon-blue))] hover:bg-[hsl(var(--neon-blue))]/10 hover:text-[hsl(var(--neon-blue))]",
        secondary:
          "bg-[hsl(var(--neon-blue))] text-[hsl(var(--foreground))] shadow-lg hover:bg-[hsl(var(--neon-blue))]/80 hover:text-[hsl(var(--foreground))] hover:scale-105 transition-transform duration-200",
        ghost: "hover:bg-[hsl(var(--neon-blue))]/10 hover:text-[hsl(var(--neon-blue))]",
        link: "text-[hsl(var(--neon-blue))] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, refFromParent) => {
    const Comp = asChild ? Slot : "button"
    const { ref, glow, btnSize, handleMouseMove, handleMouseLeave } = useButtonGlow()
    // Sound hooks
    const playHover = useSound('button-hover.wav')
    const playClick = useSound('button-click.wav')
    // Merge refs
    const setRefs = (node: HTMLButtonElement) => {
      if (typeof refFromParent === "function") refFromParent(node)
      else if (refFromParent) (refFromParent as React.MutableRefObject<HTMLButtonElement | null>).current = node
      ref.current = node
    }
    // Ambient, behind-the-button glow: very large radius, very low intensity
    const diagonal = Math.sqrt(btnSize.width ** 2 + btnSize.height ** 2)
    const glowRadius = Math.round(diagonal * 4.5)
    // Subtle text color interpolation (mostly white)
    let textColor = '#fff'
    if (glow.active && btnSize.width && btnSize.height) {
      const cx = btnSize.width / 2
      const cy = btnSize.height / 2
      const dist = Math.sqrt((glow.x - cx) ** 2 + (glow.y - cy) ** 2)
      const maxDist = diagonal * 0.5
      const proximity = Math.min(dist / maxDist, 1)
      // Only a very subtle shift
      const lerp = (a, b, t) => Math.round(a + (b - a) * t * 0.2)
      const r = lerp(255, 24, proximity)
      const g = lerp(255, 28, proximity)
      const b = lerp(255, 47, proximity)
      textColor = `rgb(${r},${g},${b})`
    }
    const glowStyle = glow.active
      ? {
          '--glow-x': `${glow.x}px`,
          '--glow-y': `${glow.y}px`,
          color: textColor,
          textShadow: '0 2px 8px #000, 0 0 8px #00eaff33, 0 0 16px #00eaff66',
          boxShadow: `0 0 64px 16px hsla(200,100%,70%,0.09), 0 0 128px 32px hsla(200,100%,70%,0.06), 0 0 0 120px transparent`,
          background: `radial-gradient(${glowRadius}px circle at ${glow.x}px ${glow.y}px, #fff0 0%, #fff3 10%, #00eaff55 25%, #00eaff33 50%, transparent 90%), linear-gradient(rgba(10,0,34,0.85), rgba(10,0,34,0.85))`,
          transition: 'background 0.12s, box-shadow 0.12s, color 0.12s',
        } as React.CSSProperties
      : { color: '#fff', textShadow: '0 2px 8px #000, 0 0 8px #00eaff33, 0 0 16px #00eaff66' }
    return (
      <Comp
        ref={setRefs}
        className={cn(buttonVariants({ variant, size, className }))}
        style={glowStyle}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onMouseEnter={e => { handleMouseMove(e); playHover(); }}
        onClick={e => { if (props.onClick) props.onClick(e); playClick(); }}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
