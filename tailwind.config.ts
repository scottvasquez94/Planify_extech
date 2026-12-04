import type { Config } from 'tailwindcss';

// Guía visual del equipo (spec-pack/11-guia-visual.md). Los valores viven en src/index.css como variables CSS;
// aquí solo se nombran. Los componentes usan estos nombres, nunca colores sueltos.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primario: {
          DEFAULT: 'var(--primario)',
          hover: 'var(--primario-hover)',
          activo: 'var(--primario-activo)',
          suave: 'var(--primario-suave)',
        },
        tinta: { DEFAULT: 'var(--tinta)', 2: 'var(--tinta-2)', 3: 'var(--tinta-3)' },
        superficie: 'var(--superficie)',
        fondo: 'var(--fondo)',
        apagado: 'var(--apagado)',
        borde: { DEFAULT: 'var(--borde)', fuerte: 'var(--borde-fuerte)' },
        exito: { DEFAULT: 'var(--exito)', suave: 'var(--exito-suave)' },
        peligro: 'var(--peligro)',
        aviso: { DEFAULT: 'var(--aviso)', suave: 'var(--aviso-suave)', texto: 'var(--aviso-texto)' },
        info: 'var(--info)',
        serie: { 1: 'var(--serie-1)', 2: 'var(--serie-2)', 3: 'var(--serie-3)', 4: 'var(--serie-4)' },
      },
      fontFamily: {
        sans: ['Geist', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: { xs: '4px', sm: '6px', md: '8px', lg: '12px', xl: '16px' },
      boxShadow: {
        tarjeta: '0 1px 2px rgba(0,0,0,0.04)',
        elevada: '0 1px 2px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.05)',
        popover: '0 0 0 1px rgba(0,0,0,0.06), 0 8px 24px rgba(0,0,0,0.08)',
        foco: '0 0 0 3px rgba(227,6,19,0.20)',
      },
      spacing: { sidebar: '248px', topbar: '56px' },
      maxWidth: { contenido: '1440px' },
    },
  },
  plugins: [],
} satisfies Config;
