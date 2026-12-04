// P-003 · Registro (HU-002, HU-018, HU-019). Rutas /expedientes/nuevo y /expedientes/:id/registro.
import { zodResolver } from '@hookform/resolvers/zod';
import { Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { z } from 'zod';
import { rpc } from '@/lib/supabase';
import { useCatalogos, useRefrescar, type Expediente } from '@/lib/datos';
import { CASOS_DEMO } from '@/demo/casos';
import { Encabezado } from '@/app/Layout';
import { useSesion } from '@/app/sesion';
import { Aviso, Boton, Campo, Entrada, ErrorAviso, Selector, Tarjeta } from '@/components/ui';
import { Voluntad } from './Voluntad';

const opcionalNum = z.preprocess((v) => (v === '' || v === null || v === undefined ? undefined : Number(v)), z.number().min(0).optional());

const esquema = z.object({
  cliente_nombres: z.string().trim().min(1, 'Escribe los nombres del cliente'),
  cliente_documento: z.string().trim().optional(),
  cliente_edad: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().int().min(18, 'Entre 18 y 100').max(100, 'Entre 18 y 100').optional()),
  estado_civil: z.string().optional(),
  negocio_nombre: z.string().trim().optional(),
  actividad: z.string().trim().min(1, 'Escribe la actividad'),
  ciiu: z.string().min(1, 'Elige el CIIU'),
  distrito: z.string().min(1, 'Elige el distrito'),
  antiguedad_anios: opcionalNum,
  tiempo_sector_anios: opcionalNum,
  regimen: z.string().optional(),
  trabajadores: opcionalNum,
  tipo_operacion: z.string().optional(),
  producto: z.string().trim().min(1, 'Escribe el producto'),
  monto: z.preprocess((v) => Number(v), z.number({ message: 'Escribe el monto' }).positive('El monto debe ser mayor que 0')),
  plazo_meses: z.preprocess((v) => Number(v), z.number().refine((n) => [6, 9, 12, 18, 24].includes(n), 'Plazo: 6, 9, 12, 18 o 24 meses')),
  destino: z.string().trim().optional(),
  caso_demo: z.string().optional(),
});
type Formulario = z.input<typeof esquema>;

const ESTADOS_CIVILES = { soltero: 'Soltero', casado: 'Casado', conviviente: 'Conviviente', divorciado: 'Divorciado', viudo: 'Viudo' };
const TIPOS = { admision: 'Admisión', ampliacion: 'Ampliación', recuperacion: 'Recuperación' };

function valores(e?: Expediente): Formulario {
  return {
    cliente_nombres: e?.cliente_nombres ?? '', cliente_documento: e?.cliente_documento ?? '', cliente_edad: e?.cliente_edad ?? '',
    estado_civil: e?.estado_civil ?? '', negocio_nombre: e?.negocio_nombre ?? '', actividad: e?.actividad ?? '', ciiu: e?.ciiu ?? '',
    distrito: e?.distrito ?? '', antiguedad_anios: e?.antiguedad_anios ?? '', tiempo_sector_anios: e?.tiempo_sector_anios ?? '',
    regimen: e?.regimen ?? '', trabajadores: e?.trabajadores ?? '', tipo_operacion: e?.tipo_operacion ?? 'admision',
    producto: e?.producto ?? 'Capital de trabajo MYPE', monto: e?.monto ?? '', plazo_meses: e?.plazo_meses ?? 12,
    destino: e?.destino ?? '', caso_demo: e?.caso_demo ?? '',
  };
}

function FormularioRegistro({ e }: { e?: Expediente }) {
  const { rol } = useSesion();
  const cat = useCatalogos();
  const navegar = useNavigate();
  const refrescar = useRefrescar(e?.id);
  const soloLectura = !!e && (rol !== 'asesor' || e.estado !== 'en_captura');
  const [error, setError] = useState<unknown>(null);
  const [guardado, setGuardado] = useState(false);
  const [caso, setCaso] = useState('');
  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting, isDirty } } = useForm<Formulario>({
    resolver: zodResolver(esquema), defaultValues: valores(e),
  });
  useEffect(() => { reset(valores(e)); }, [e, reset]);
  const distrito = watch('distrito');
  const provincia = cat.data?.distritos.find((d) => d.distrito === distrito)?.provincia ?? '';
  const casoElegido = CASOS_DEMO.find((c) => c.clave === caso);

  const enviar = handleSubmit(async (datos) => {
    setError(null); setGuardado(false);
    try {
      if (!e) {
        const r = await rpc<{ resultado: 1; mensaje: string; id: string }>('rpc_crear_expediente', { p_datos: datos });
        // "Prellenar caso de demo" también registra 2 referencias sintéticas positivas (09 P-003)
        if (casoElegido && datos.caso_demo === casoElegido.clave) {
          for (const ref of casoElegido.referencias) {
            await rpc('rpc_registrar_referencia', { p_expediente: r.id, p_fuente: ref.fuente, p_resultado: ref.resultado, p_comentario: ref.comentario });
          }
        }
        refrescar();
        navegar(`/expedientes/${r.id}/registro`, { replace: true });
      } else {
        await rpc('rpc_actualizar_expediente', { p_expediente: e.id, p_datos: datos });
        refrescar(); setGuardado(true);
      }
    } catch (err) { setError(err); }
  });

  const campo = (k: keyof Formulario) => ({ ...register(k), id: k, error: !!errors[k], disabled: soloLectura });
  const err = (k: keyof Formulario) => errors[k]?.message as string | undefined;

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      {!e && (
        <Tarjeta>
          <div className="flex flex-wrap items-end gap-2">
            <Campo etiqueta="Prellenar caso de demo" htmlFor="caso" className="min-w-[240px] flex-1">
              <Selector id="caso" value={caso} onChange={(x) => setCaso(x.target.value)}>
                <option value="">Elige un caso sintético</option>
                {CASOS_DEMO.map((c) => <option key={c.clave} value={c.clave}>{c.nombre}</option>)}
              </Selector>
            </Campo>
            {/* Espera al catálogo: sin sus opciones, el CIIU y el distrito prellenados quedarían vacíos */}
            <Boton type="button" icono={<Wand2 className="h-4 w-4" aria-hidden />} disabled={!casoElegido || !cat.data}
              onClick={() => casoElegido && reset({ ...valores(), ...casoElegido.datos } as Formulario, { keepDefaultValues: true })}>
              Prellenar
            </Boton>
          </div>
          {casoElegido && <p className="mt-2 text-xs text-tinta-3">También registra 2 referencias sintéticas positivas al crear el expediente.</p>}
        </Tarjeta>
      )}

      <Tarjeta titulo="Cliente">
        <div className="grid gap-3 md:grid-cols-2">
          <Campo etiqueta="Nombres" htmlFor="cliente_nombres" error={err('cliente_nombres')}><Entrada {...campo('cliente_nombres')} /></Campo>
          <Campo etiqueta="Documento (DNI o RUC)" htmlFor="cliente_documento" ayuda="Se guarda enmascarado: 4•••••21. No se usa en el cálculo.">
            <Entrada {...campo('cliente_documento')} inputMode="numeric" autoComplete="off" />
          </Campo>
          <Campo etiqueta="Edad" htmlFor="cliente_edad" error={err('cliente_edad')}><Entrada {...campo('cliente_edad')} type="number" /></Campo>
          <Campo etiqueta="Estado civil" htmlFor="estado_civil" ayuda="Solo para el expediente; no se usa en el cálculo.">
            <Selector {...campo('estado_civil')}>
              <option value="">—</option>
              {Object.entries(ESTADOS_CIVILES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Selector>
          </Campo>
        </div>
      </Tarjeta>

      <Tarjeta titulo="Negocio">
        <div className="grid gap-3 md:grid-cols-2">
          <Campo etiqueta="Nombre comercial" htmlFor="negocio_nombre" ayuda="Solo para el expediente; no se usa en el cálculo."><Entrada {...campo('negocio_nombre')} /></Campo>
          <Campo etiqueta="Actividad" htmlFor="actividad" error={err('actividad')}><Entrada {...campo('actividad')} /></Campo>
          <Campo etiqueta="CIIU" htmlFor="ciiu" error={err('ciiu')}>
            <Selector {...campo('ciiu')}>
              <option value="">Elige del catálogo</option>
              {cat.data?.ciiu.map((c) => <option key={c.codigo} value={c.codigo}>{c.codigo} · {c.descripcion}</option>)}
            </Selector>
          </Campo>
          <Campo etiqueta="Distrito" htmlFor="distrito" error={err('distrito')}>
            <Selector {...campo('distrito')}>
              <option value="">Elige uno de los 9 soportados</option>
              {cat.data?.distritos.map((d) => <option key={d.distrito} value={d.distrito}>{d.distrito}</option>)}
            </Selector>
          </Campo>
          <Campo etiqueta="Provincia" htmlFor="provincia"><Entrada id="provincia" value={provincia} readOnly /></Campo>
          <Campo etiqueta="Antigüedad del negocio (años)" htmlFor="antiguedad_anios"><Entrada {...campo('antiguedad_anios')} type="number" step="0.5" /></Campo>
          <Campo etiqueta="Tiempo en el sector (años en el rubro)" htmlFor="tiempo_sector_anios" ayuda="Solo para el expediente; no se usa en el cálculo."><Entrada {...campo('tiempo_sector_anios')} type="number" step="0.5" /></Campo>
          <Campo etiqueta="Régimen" htmlFor="regimen">
            <Selector {...campo('regimen')}>
              <option value="">—</option>
              {['RUS', 'RER', 'MYPE Tributario', 'General'].map((r) => <option key={r} value={r}>{r}</option>)}
            </Selector>
          </Campo>
          <Campo etiqueta="Trabajadores" htmlFor="trabajadores"><Entrada {...campo('trabajadores')} type="number" /></Campo>
        </div>
      </Tarjeta>

      <Tarjeta titulo="Solicitud">
        <div className="grid gap-3 md:grid-cols-2">
          <Campo etiqueta="Tipo de operación" htmlFor="tipo_operacion">
            <Selector {...campo('tipo_operacion')}>{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Selector>
          </Campo>
          <Campo etiqueta="Producto" htmlFor="producto" error={err('producto')}><Entrada {...campo('producto')} /></Campo>
          <Campo etiqueta="Monto solicitado (S/)" htmlFor="monto" error={err('monto')}><Entrada {...campo('monto')} type="number" step="100" /></Campo>
          <Campo etiqueta="Plazo" htmlFor="plazo_meses" error={err('plazo_meses')}>
            <Selector {...campo('plazo_meses')}>{[6, 9, 12, 18, 24].map((p) => <option key={p} value={p}>{p} meses</option>)}</Selector>
          </Campo>
          <Campo etiqueta="Destino del crédito" htmlFor="destino" className="md:col-span-2"><Entrada {...campo('destino')} /></Campo>
        </div>
      </Tarjeta>

      <ErrorAviso error={error} />
      {guardado && !isDirty && <Aviso tipo="exito">Cambios guardados</Aviso>}
      {!soloLectura && (
        <div className="flex justify-end">
          <Boton type="submit" variante="primario" cargando={isSubmitting} textoCargando="Guardando…">
            {e ? 'Guardar cambios' : 'Crear expediente'}
          </Boton>
        </div>
      )}
    </form>
  );
}

export function NuevoExpediente() {
  const { rol } = useSesion();
  return (
    <div className="mx-auto max-w-formulario space-y-4">
      <Encabezado titulo="Nuevo expediente" linea="Registra al cliente, su negocio y lo que pide. Los datos personales del cliente se guardan protegidos y no se usan en el cálculo." />
      {rol === 'asesor' ? <FormularioRegistro /> : <Aviso tipo="aviso">Solo el perfil Asesor crea expedientes.</Aviso>}
    </div>
  );
}

export function Registro() {
  const e = useOutletContext<Expediente>();
  return (
    <div className="space-y-4">
      <Encabezado titulo="Registro" linea="Datos del cliente, del negocio y de la solicitud, y la voluntad de pago (primero la voluntad, después la capacidad)." />
      {e.estado === 'descartado' && (
        <Aviso tipo="aviso" titulo="Expediente descartado">{e.comentario_descarte}</Aviso>
      )}
      <Voluntad e={e} />
      <FormularioRegistro e={e} />
    </div>
  );
}
