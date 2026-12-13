import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        serif: [
          'var(--font-serif)',
          '"Noto Serif"',
          '"Noto Serif Devanagari"',
          '"Noto Serif CJK SC"',
          'Georgia',
          'serif',
        ],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        border: 'hsl(var(--border))',
        'border-strong': 'hsl(var(--border-strong))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        'subtle-foreground': 'hsl(var(--subtle-foreground))',
        surface: {
          sunken: 'hsl(var(--surface-sunken))',
          elevated: 'hsl(var(--elevated))',
          scrim: 'hsl(var(--scrim))',
        },
        'surface-sunken': 'hsl(var(--surface-sunken))',
        elevated: 'hsl(var(--elevated))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
          soft: 'hsl(var(--primary) / 0.12)',
        },
        'primary-soft': 'hsl(var(--primary) / 0.12)',
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        status: {
          running: 'hsl(var(--status-running))',
          verified: 'hsl(var(--status-verified))',
          paused: 'hsl(var(--status-paused))',
          failed: 'hsl(var(--status-failed))',
          neutral: 'hsl(var(--status-neutral))',
        },
        agent: {
          planner: 'hsl(var(--agent-planner))',
          researcher: 'hsl(var(--agent-researcher))',
          supervisor: 'hsl(var(--agent-supervisor))',
          critic: 'hsl(var(--agent-critic))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        elevated: 'var(--shadow-elevated)',
      },
      zIndex: {
        wxo: '40',
        tour: '50',
        drawer: '60',
        modal: '70',
        toast: '80',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
