// Fuentes de los hallazgos del agente explorador (pedido del Dev API, 2026-12-04; PLN-PA-083).
// Todo viene tal cual de la respuesta guardada de /agent/proyeccion: inteligencia_mercado (INEI/BCRP, SBS, Cámara de
// Comercio, seguridad territorial), contexto_climatico y fuentes_consultadas. La web solo muestra y enlaza.
import { ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Proyeccion } from '@/lib/api/tipos';
import { Etiqueta } from '@/components/ui';

type Pilar = { fuente?: string; en_vivo?: boolean; resumen?: string; fuente_url?: string; urls?: string[] };
type Mercado = Record<string, unknown> & { fuentes_consultadas?: string[] };

const PILARES: [string, string][] = [
  ['inei', 'INEI / BCRP'],
  ['sbs', 'SBS'],
  ['camara_comercio', 'Cámara de Comercio'],
  ['seguridad_territorial', 'Seguridad territorial'],
];

/** Solo enlaces http(s): nunca javascript: ni otros esquemas que pudieran venir en un texto. */
function urlSegura(u: unknown): string | null {
  if (typeof u !== 'string') return null;
  try {
    const x = new URL(u.trim());
    return x.protocol === 'https:' || x.protocol === 'http:' ? x.toString() : null;
  } catch {
    return null;
  }
}

const dominio = (u: string) => new URL(u).hostname.replace(/^www\./, '');

export function Enlace({ href, children }: { href: string; children?: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className="inline-flex items-center gap-1 break-all text-primario underline-offset-2 hover:underline">
      {children ?? dominio(href)}<ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
    </a>
  );
}

/** Texto con sus URLs convertidas en enlaces ("… Fuente: https://…"). */
export function TextoConEnlaces({ texto }: { texto: string }) {
  const partes = texto.split(/(https?:\/\/[^\s<>"')\]]+)/g);
  return (
    <>
      {partes.map((p, i) => {
        if (i % 2 === 0) return <span key={i}>{p}</span>;
        const limpio = p.replace(/[.,;:]+$/, '');
        const resto = p.slice(limpio.length);
        const url = urlSegura(limpio);
        return url ? <span key={i}><Enlace href={url} />{resto}</span> : <span key={i}>{p}</span>;
      })}
    </>
  );
}

/** El resumen sin el "Fuente: <url>" final: el enlace se muestra aparte. */
const sinFuente = (s: string) => s.replace(/\s*Fuentes?:\s*https?:\/\/\S+\s*$/i, '').trim();

function datos(p: Proyeccion) {
  const m = ((p as { inteligencia_mercado?: unknown }).inteligencia_mercado ?? {}) as Mercado;
  const pilares = PILARES.map(([k, nombre]) => {
    const x = (m[k] ?? null) as Pilar | null;
    if (!x || !x.resumen) return null;
    const urls = [x.fuente_url, ...(x.urls ?? [])].map(urlSegura).filter((u): u is string => !!u);
    return { k, nombre, enVivo: x.en_vivo === true, resumen: sinFuente(String(x.resumen)), urls: [...new Set(urls)] };
  }).filter((x): x is NonNullable<typeof x> => !!x);
  const clima = ((p as { contexto_climatico?: unknown }).contexto_climatico ?? {}) as {
    alerta_climatica?: string; telemetria?: { fuente_url?: string };
  };
  const climaUrl = urlSegura(clima.telemetria?.fuente_url);
  const todas = [...new Set((m.fuentes_consultadas ?? []).map(urlSegura).filter((u): u is string => !!u))];
  return { pilares, clima: clima.alerta_climatica ? { texto: sinFuente(clima.alerta_climatica), url: climaUrl } : null, todas };
}

export function hayFuentes(p?: Proyeccion | null): boolean {
  if (!p) return false;
  const d = datos(p);
  return d.pilares.length > 0 || !!d.clima || d.todas.length > 0;
}

export function FuentesHallazgos({ p }: { p: Proyeccion }) {
  const d = datos(p);
  return (
    <div className="space-y-4 text-sm">
      <p className="text-tinta-2">Información del mercado que Planify consultó para esta proyección, con el enlace a cada fuente.</p>
      {d.pilares.length > 0 && (
        <ul className="divide-y divide-borde rounded-md border border-borde">
          {d.pilares.map((x) => (
            <li key={x.k} className="space-y-1.5 px-3 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{x.nombre}</span>
                <Etiqueta tono={x.enVivo ? 'info' : 'neutral'}>{x.enVivo ? 'Consulta en vivo' : 'Dato de respaldo'}</Etiqueta>
              </div>
              <p className="text-tinta-2">{x.resumen}</p>
              {x.urls.length > 0 && (
                <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  <span className="text-tinta-3">Fuente:</span>
                  {x.urls.map((u) => <Enlace key={u} href={u} />)}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {d.clima && (
        <div className="space-y-1.5 rounded-md border border-borde px-3 py-3">
          <span className="font-medium">Clima</span>
          <p className="text-tinta-2">{d.clima.texto}</p>
          {d.clima.url && <p className="text-xs"><span className="text-tinta-3">Fuente: </span><Enlace href={d.clima.url} /></p>}
        </div>
      )}
      {d.todas.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-tinta-3">Todas las fuentes consultadas</p>
          <ul className="space-y-1 text-xs">
            {d.todas.map((u) => <li key={u}><Enlace href={u}>{u.replace(/^https?:\/\/(www\.)?/, '')}</Enlace></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
