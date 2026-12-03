import { Link, Route, Routes } from 'react-router-dom';

// Esqueleto (PLN-T-003). Las rutas reales salen de spec-pack/07 §4.1 y se agregan con cada pantalla.
const modoDemo = import.meta.env.VITE_MODO_DEMO === 'true';

function Inicio() {
  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="font-titulo text-3xl font-bold text-cobalto">Planify</h1>
      <p className="mt-2 text-tenue">Cronograma de pagos que sigue el ciclo del negocio · Caja Trujillo</p>
      {modoDemo && (
        <span className="mt-4 inline-block rounded bg-cobalto-suave px-2 py-1 text-sm text-cobalto">Modo demo</span>
      )}
      <p className="mt-6">
        <Link className="text-cobalto underline" to="/expedientes">
          Ir a expedientes
        </Link>
      </p>
    </main>
  );
}

function Pendiente() {
  return (
    <main className="mx-auto max-w-xl p-8">
      <p className="text-tenue">Pantalla pendiente de construir.</p>
      <Link className="text-cobalto underline" to="/">
        Volver
      </Link>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="*" element={<Pendiente />} />
    </Routes>
  );
}
