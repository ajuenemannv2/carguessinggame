import type { Config } from "tailwindcss";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: "2rem",
			screens: {
				"2xl": "1400px",
			},
		},
		extend: {
			colors: {
				border: "hsl(var(--border))",
				input: "hsl(var(--input))",
				ring: "hsl(var(--ring))",
				background: "hsl(var(--background))",
				foreground: "hsl(var(--foreground))",
				primary: {
					DEFAULT: "hsl(var(--primary))",
					foreground: "hsl(var(--primary-foreground))",
				},
				secondary: {
					DEFAULT: "hsl(var(--secondary))",
					foreground: "hsl(var(--secondary-foreground))",
				},
				destructive: {
					DEFAULT: "hsl(var(--destructive))",
					foreground: "hsl(var(--destructive-foreground))",
				},
				muted: {
					DEFAULT: "hsl(var(--muted))",
					foreground: "hsl(var(--muted-foreground))",
				},
				accent: {
					DEFAULT: "hsl(var(--accent))",
					foreground: "hsl(var(--accent-foreground))",
				},
				popover: {
					DEFAULT: "hsl(var(--popover))",
					foreground: "hsl(var(--popover-foreground))",
				},
				card: {
					DEFAULT: "hsl(var(--card))",
					foreground: "hsl(var(--card-foreground))",
				},
				// Modern Tactile Palette
				'tactile-bg': '#050506',       // Deep Void
				'tactile-void': '#020203',     // Absolute Black/Blue
				'tactile-surface': '#18181b',  // Zinc 900
				'tactile-surface-hover': '#27272a', // Zinc 800
				'tactile-border': '#27272a',   // Zinc 800
				'tactile-text': '#f4f4f5',     // Zinc 100
				'tactile-text-muted': '#a1a1aa', // Zinc 400
				'tactile-blue': '#3b82f6',     // Blue 500
				'tactile-orange': '#f97316',   // Orange 500
				'tactile-green': '#22c55e',    // Green 500
				'tactile-red': '#ef4444',      // Red 500
			},
			borderRadius: {
				lg: "var(--radius)",
				md: "calc(var(--radius) - 2px)",
				sm: "calc(var(--radius) - 4px)",
			},
			fontFamily: {
				sans: ['Inter', 'sans-serif'],
				display: ['Orbitron', 'sans-serif'], // Kept for logo but used overwhelmingly less
				mono: ['JetBrains Mono', 'monospace'],
			},
			boxShadow: {
				'tactile': '0 4px 6px -1px rgba(0, 0, 0, 0.5), 0 2px 4px -1px rgba(0, 0, 0, 0.3)',
				'tactile-lg': '0 10px 15px -3px rgba(0, 0, 0, 0.6), 0 4px 6px -2px rgba(0, 0, 0, 0.4)',
				'tactile-sm': '0 1px 2px 0 rgba(0, 0, 0, 0.4)',
				'glow': '0 0 15px rgba(59, 130, 246, 0.3)',
			},
			keyframes: {
				"accordion-down": {
					from: { height: "0" },
					to: { height: "var(--radix-accordion-content-height)" },
				},
				"accordion-up": {
					from: { height: "var(--radix-accordion-content-height)" },
					to: { height: "0" },
				},
				float: {
					'0%, 100%': { transform: 'translateY(0)' },
					'50%': { transform: 'translateY(-3px)' }, // Very subtle float
				},
				breathe: {
					'0%, 100%': { transform: 'scale(1)', opacity: '1' },
					'50%': { transform: 'scale(1.02)', opacity: '0.9' }, // Organic breathing
				},
				glint: {
					'0%': { transform: 'translateX(-100%) skewX(-15deg)', opacity: '0' },
					'20%': { opacity: '1' },
					'100%': { transform: 'translateX(200%) skewX(-15deg)', opacity: '0' },
				},
				shine: {
					'0%': { backgroundPosition: '200% center' },
					'100%': { backgroundPosition: '-200% center' },
				},
				sparkle: {
					'0%': { transform: 'scale(0) rotate(0deg)', opacity: '0' },
					'25%': { transform: 'scale(1.2) rotate(180deg)', opacity: '1' },
					'75%': { transform: 'scale(1.2) rotate(180deg)', opacity: '1' },
					'100%': { transform: 'scale(0) rotate(360deg)', opacity: '0' },
				}
			},
			animation: {
				"accordion-down": "accordion-down 0.2s ease-out",
				"accordion-up": "accordion-up 0.2s ease-out",
				'float': 'float 10s ease-in-out infinite',
				'breathe': 'breathe 8s ease-in-out infinite',
				'pulse-slow': 'pulse 8s cubic-bezier(0.4, 0, 0.6, 1) infinite',
				'glint': 'glint 3s ease-in-out infinite',
				'shine': 'shine 4s ease-in-out infinite',
				'sparkle': 'sparkle 4s ease-in-out infinite',
			},
		},
	},
	plugins: [require("tailwindcss-animate"), require('tailwind-scrollbar')],
} satisfies Config;
