const config = {
  content: [
    './src/**/*.{ts,tsx,mdx}',
    '../../apps/web/src/**/*.{ts,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: 'var(--color-bg)',
        surface: {
          DEFAULT: 'var(--color-surface)',
          elevated: 'var(--color-surface-elevated)',
          hover: 'var(--color-surface-hover)',
          dark: 'var(--color-surface-dark)',
        },
        camera: 'var(--color-camera-bg)',
        border: {
          DEFAULT: 'var(--color-border)',
          input: 'var(--color-border-input)',
        },
        text: {
          DEFAULT: 'var(--color-text)',
          muted: 'var(--color-text-muted)',
          'on-dark': 'var(--color-text-on-dark)',
          'on-dark-muted': 'var(--color-text-on-dark-muted)',
        },
        accent: {
          DEFAULT: 'var(--color-accent)',
          hover: 'var(--color-accent-hover)',
          soft: 'var(--color-accent-soft)',
          text: 'var(--color-accent-text)',
        },
        'on-accent': 'var(--color-on-accent)',
        danger: {
          DEFAULT: 'var(--color-danger)',
          soft: 'var(--color-danger-soft)',
        },
        success: {
          DEFAULT: 'var(--color-success)',
          soft: 'var(--color-success-soft)',
        },
        warning: {
          DEFAULT: 'var(--color-warning)',
          soft: 'var(--color-warning-soft)',
        },
        'focus-ring': 'var(--color-focus-ring)',
      },
      fontFamily: {
        sans: ['var(--font-sans)'] as [string],
        mono: ['var(--font-mono)'] as [string],
      },
      fontSize: {
        xs: ['var(--text-xs)', { lineHeight: 'var(--leading-xs)', fontWeight: '500' }] as [string, { lineHeight: string; fontWeight: string }],
        sm: ['var(--text-sm)', { lineHeight: 'var(--leading-sm)', fontWeight: '400' }] as [string, { lineHeight: string; fontWeight: string }],
        base: ['var(--text-base)', { lineHeight: 'var(--leading-base)', fontWeight: '400' }] as [string, { lineHeight: string; fontWeight: string }],
        lg: ['var(--text-lg)', { lineHeight: 'var(--leading-lg)', fontWeight: '600' }] as [string, { lineHeight: string; fontWeight: string }],
        xl: ['var(--text-xl)', { lineHeight: 'var(--leading-xl)', fontWeight: '700' }] as [string, { lineHeight: string; fontWeight: string }],
        display: ['var(--text-display)', { lineHeight: 'var(--leading-display)', fontWeight: '700' }] as [string, { lineHeight: string; fontWeight: string }],
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        pill: 'var(--radius-pill)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        pop: 'var(--shadow-pop)',
      },
      transitionDuration: {
        fast: 'var(--motion-fast)',
        base: 'var(--motion-base)',
      },
      transitionTimingFunction: {
        standard: 'var(--ease-standard)',
      },
      maxWidth: {
        content: 'var(--layout-max-width)',
      },
      spacing: {
        sidebar: 'var(--layout-sidebar-width)',
        header: 'var(--layout-header-height)',
        'bottom-nav': 'var(--layout-bottom-nav-height)',
        'action-bar': 'var(--layout-action-toolbar-height)',
      },
    },
  },
  plugins: [],
};

export default config;
