import type { Config } from 'tailwindcss';

// Colores y fuentes del prototipo (spec-pack/prototipo/mvp.html, :root). Los valores viven en src/index.css
// como variables CSS con modo claro y oscuro; aquí solo se nombran.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fondo: 'var(--bg)',
        tarjeta: 'var(--card)',
        tinta: 'var(--ink)',
        tenue: 'var(--mut)',
        cobalto: { DEFAULT: 'var(--co)', suave: 'var(--coz)' },
        linea: 'var(--line)',
        naranja: { DEFAULT: 'var(--or)', suave: 'var(--orz)' }, // solo para alertas
      },
      fontFamily: {
        titulo: ['"Space Grotesk"', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
} satisfies Config;
