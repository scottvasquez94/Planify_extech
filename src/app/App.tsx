import { Link, Route, Routes } from 'react-router-dom';

// Esqueleto (PLN-T-003). Las rutas reales salen de spec-pack/07 §4.1 y se agregan con cada pantalla.
const modoDemo = import.meta.env.VITE_MODO_DEMO === 'true';

function Inicio() {
  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-3xl font-semibold tracking-tight text-tinta">Planify</h1>
      <p className="mt-2 text-tinta-2">Cronograma de pagos que sigue el ciclo del negocio · Caja Trujillo</p>
      {modoDemo && (
        <span className="mt-4 inline-block rounded-full bg-primario-suave px-2.5 py-0.5 text-xs font-medium text-primario">Modo demo</span>
      )}
      <p className="mt-6">
        <Link className="text-primario underline" to="/expedientes">
          Ir a expedientes
        </Link>
      </p>
    </main>
  );
}

function Pendiente() {
  return (
    <main className="mx-auto max-w-xl p-8">
      <p className="text-tinta-2">Pantalla pendiente de construir.</p>
      <Link className="text-primario underline" to="/">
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
