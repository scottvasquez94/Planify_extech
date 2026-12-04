import type { Config } from 'tailwindcss';

// Guía visual v2 del equipo (spec-pack/11-guia-visual.md). Los valores viven en src/index.css como variables CSS;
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
          'suave-texto': 'var(--primario-suave-texto)',
        },
        tinta: { DEFAULT: 'var(--tinta)', 2: 'var(--tinta-2)', 3: 'var(--tinta-3)', deshabilitada: 'var(--tinta-deshabilitada)' },
        superficie: 'var(--superficie)',
        fondo: 'var(--fondo)',
        velo: 'var(--velo)',
        apagado: 'var(--apagado)',
        'solo-lectura': 'var(--solo-lectura)',
        borde: { DEFAULT: 'var(--borde)', fuerte: 'var(--borde-fuerte)', campo: 'var(--borde-campo)' },
        exito: { DEFAULT: 'var(--exito)', solido: 'var(--exito-solido)', suave: 'var(--exito-suave)' },
        peligro: { DEFAULT: 'var(--peligro)', suave: 'var(--peligro-suave)' },
        aviso: { DEFAULT: 'var(--aviso)', solido: 'var(--aviso-solido)', suave: 'var(--aviso-suave)' },
        info: { DEFAULT: 'var(--info)', suave: 'var(--info-suave)' },
        revision: { DEFAULT: 'var(--revision)', suave: 'var(--revision-suave)' },
        graf: {
          1: 'var(--graf-1)', 2: 'var(--graf-2)', 3: 'var(--graf-3)', 4: 'var(--graf-4)', 5: 'var(--graf-5)',
          grilla: 'var(--graf-grilla)',
        },
      },
      fontFamily: {
        sans: ['Geist', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'metrica-lg': ['2rem', { lineHeight: '1.1', letterSpacing: '-0.04em', fontWeight: '600' }],
        'metrica-md': ['1.5rem', { lineHeight: '1.15', letterSpacing: '-0.03em', fontWeight: '600' }],
        seccion: ['0.6875rem', { lineHeight: '1.3', letterSpacing: '0.04em', fontWeight: '500' }],
      },
      borderRadius: { xs: '4px', sm: '6px', md: '8px', lg: '12px', xl: '16px' },
      boxShadow: {
        tarjeta: '0 1px 2px rgba(0,0,0,0.04)',
        elevada: '0 1px 2px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.05)',
        popover: '0 0 0 1px rgba(0,0,0,0.06), 0 8px 24px rgba(0,0,0,0.08)',
        modal: '0 0 0 1px rgba(0,0,0,0.06), 0 24px 48px rgba(0,0,0,0.16)',
        foco: '0 0 0 3px rgba(227,6,19,0.20)',
        'foco-peligro': '0 0 0 3px rgba(185,28,28,0.20)',
      },
      spacing: { sidebar: '248px', topbar: '56px', riel: '320px' },
      maxWidth: { contenido: '1440px', formulario: '880px' },
      transitionDuration: { rapida: '120ms', base: '180ms', lenta: '280ms' },
    },
  },
  plugins: [],
} satisfies Config;
