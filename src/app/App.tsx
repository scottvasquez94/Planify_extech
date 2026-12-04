import { Navigate, Route, Routes } from 'react-router-dom';
import { LayoutExpediente, LayoutGeneral } from './Layout';
import { ProveedorSesion } from './sesion';
import { Bandeja } from '@/features/bandeja/Bandeja';
import { NuevoExpediente, Registro } from '@/features/registro/Registro';
import { Datos } from '@/features/datos/Datos';
import { Validacion } from '@/features/validacion/Validacion';
import { Entrevista } from '@/features/entrevista/Entrevista';
import { Proyeccion } from '@/features/proyeccion/Proyeccion';
import { Cronograma } from '@/features/cronograma/Cronograma';
import { Reporte } from '@/features/reporte/Reporte';

// Rutas de spec-pack/07 §4.1. Sin /login en el MVP (PLN-PA-080): la web entra sola.
export default function App() {
  return (
    <ProveedorSesion>
      <Routes>
        <Route element={<LayoutGeneral />}>
          <Route path="/expedientes" element={<Bandeja />} />
          <Route path="/expedientes/nuevo" element={<NuevoExpediente />} />
        </Route>
        <Route path="/expedientes/:id" element={<LayoutExpediente />}>
          <Route index element={<Navigate to="registro" replace />} />
          <Route path="registro" element={<Registro />} />
          <Route path="datos" element={<Datos />} />
          <Route path="validacion" element={<Validacion />} />
          <Route path="entrevista" element={<Entrevista />} />
          <Route path="proyeccion" element={<Proyeccion />} />
          <Route path="cronograma" element={<Cronograma />} />
          <Route path="reporte" element={<Reporte />} />
        </Route>
        <Route path="*" element={<Navigate to="/expedientes" replace />} />
      </Routes>
    </ProveedorSesion>
  );
}
