// Casos de prueba para "Prellenar" (spec-pack/09 P-003). Datos 100% sintéticos.
// El caso calzado es el caso dorado de spec-pack/01 (el mismo de scripts/caso-dorado.js) y el único grabado para el modo demo.
// Los demás se prueban contra la API real; su Excel lo genera scripts/casos-prueba.js en public/plantillas/casos/<clave>.xlsx.
export interface CasoDemo {
  clave: string;
  nombre: string;
  /** Excel de 12 meses del caso, para la pantalla Datos del negocio */
  excel: string;
  datos: Record<string, string | number>;
  referencias: { fuente: string; resultado: string; comentario: string }[];
  voluntad: string;
  /** Respuestas sugeridas por tema que pregunta la entrevista (estacionalidad, gastos_fijos, …) */
  respuestas: Record<string, string>;
}

const base = { tipo_operacion: 'admision', producto: 'Capital de trabajo MYPE', plazo_meses: 12 };

export const CASOS_DEMO: CasoDemo[] = [
  {
    clave: 'calzado', nombre: 'Calzado · El Porvenir (caso dorado)', excel: '/plantillas/caso-dorado.xlsx',
    datos: {
      ...base, cliente_nombres: 'Cliente sintético de calzado', cliente_documento: '45879621', cliente_edad: 42, estado_civil: 'casado',
      negocio_nombre: 'Calzados El Porvenir (demo)', actividad: 'Fabricación de calzado', ciiu: '1520', distrito: 'El Porvenir',
      antiguedad_anios: 6, tiempo_sector_anios: 10, regimen: 'RUS', trabajadores: 2,
      monto: 15000, destino: 'Cuero y suelas para campaña escolar', caso_demo: 'calzado',
    },
    referencias: [
      { fuente: 'proveedor', resultado: 'positiva', comentario: 'Proveedor de cuero: compra cada mes y paga puntual.' },
      { fuente: 'vecino', resultado: 'positiva', comentario: 'Vecinos confirman el taller hace 6 años.' },
    ],
    voluntad: 'Paga puntual a su proveedor de cuero; los vecinos confirman el taller hace 6 años.',
    respuestas: {
      estacionalidad: 'Vendo más en diciembre, enero y febrero por la campaña escolar, y en julio por Fiestas Patrias. Abril, junio y agosto son flojos',
      gastos_fijos: 'Pago 600 de alquiler, unos 260 de luz y agua, y 1,200 al ayudante',
      otras_deudas: 'No tengo otros préstamos',
      carga_familiar_mensual: 'En la casa gastamos unos 1,400 al mes',
      capital_trabajo: 'El préstamo es para comprar cuero y suelas para la campaña escolar',
    },
  },
  {
    clave: 'agro', nombre: 'Agricultor · Virú', excel: '/plantillas/casos/agro.xlsx',
    datos: {
      ...base, cliente_nombres: 'Cliente sintético agricultor', cliente_documento: '40213377', cliente_edad: 51, estado_civil: 'conviviente',
      negocio_nombre: 'Parcela demo', actividad: 'Cultivo de espárrago y palta', ciiu: '0122', distrito: 'Virú',
      antiguedad_anios: 12, tiempo_sector_anios: 20, regimen: 'RUS', trabajadores: 3,
      monto: 12000, destino: 'Fertilizantes y riego', caso_demo: 'agro',
    },
    referencias: [
      { fuente: 'proveedor', resultado: 'positiva', comentario: 'Proveedor de abonos: cumple sus pagos de campaña.' },
      { fuente: 'negocio_cercano', resultado: 'positiva', comentario: 'Agricultores vecinos lo conocen hace años.' },
    ],
    voluntad: 'Cumple sus pagos de campaña con el proveedor de abonos.',
    respuestas: {
      estacionalidad: 'La cosecha fuerte es de mayo a agosto; de enero a marzo casi no vendo',
      gastos_fijos: 'Pago 900 de agua de riego y 600 de un peón fijo',
      otras_deudas: 'Tengo un préstamo con una cooperativa, pago 400 al mes',
      carga_familiar_mensual: 'En la casa gastamos unos 1,800 al mes',
      capital_trabajo: 'Es para fertilizantes y mejorar el riego antes de la campaña',
    },
  },
  {
    clave: 'ropa', nombre: 'Tienda de ropa · Trujillo', excel: '/plantillas/casos/ropa.xlsx',
    datos: {
      ...base, cliente_nombres: 'Cliente sintético de ropa', cliente_documento: '47720418', cliente_edad: 35, estado_civil: 'soltero',
      negocio_nombre: 'Tienda demo', actividad: 'Venta de prendas de vestir', ciiu: '4771', distrito: 'Trujillo',
      antiguedad_anios: 4, tiempo_sector_anios: 7, regimen: 'RER', trabajadores: 1,
      monto: 8000, destino: 'Mercadería para Fiestas Patrias y Navidad', caso_demo: 'ropa',
    },
    referencias: [
      { fuente: 'proveedor', resultado: 'positiva', comentario: 'Proveedor de mercadería: paga a tiempo.' },
      { fuente: 'cliente', resultado: 'positiva', comentario: 'Clientes frecuentes confirman la tienda.' },
    ],
    voluntad: 'Paga a tiempo a su proveedor de mercadería.',
    respuestas: {
      estacionalidad: 'Vendo más en julio por Fiestas Patrias y en diciembre por Navidad; febrero es el mes más flojo',
      gastos_fijos: 'Pago 1,200 de alquiler del puesto y 500 de luz y servicios',
      otras_deudas: 'No tengo otros préstamos',
      carga_familiar_mensual: 'Gasto unos 1,500 al mes en la casa',
      capital_trabajo: 'Es para comprar mercadería para julio y diciembre',
    },
  },
  {
    clave: 'restaurante', nombre: 'Restaurante · Trujillo', excel: '/plantillas/casos/restaurante.xlsx',
    datos: {
      ...base, cliente_nombres: 'Cliente sintético de restaurante', cliente_documento: '43308812', cliente_edad: 39, estado_civil: 'casado',
      negocio_nombre: 'Restaurante demo', actividad: 'Restaurante de menú y platos a la carta', ciiu: '5610', distrito: 'Trujillo',
      antiguedad_anios: 5, tiempo_sector_anios: 9, regimen: 'RER', trabajadores: 4,
      monto: 20000, destino: 'Cocina industrial y mesas para la temporada de verano', caso_demo: 'restaurante',
    },
    referencias: [
      { fuente: 'proveedor', resultado: 'positiva', comentario: 'Proveedor de pescado y verduras: paga cada semana.' },
      { fuente: 'negocio_cercano', resultado: 'positiva', comentario: 'Negocios de la cuadra confirman el local hace 5 años.' },
    ],
    voluntad: 'Paga cada semana a sus proveedores de insumos; el local funciona hace 5 años.',
    respuestas: {
      estacionalidad: 'Enero y febrero son los mejores por el verano; también julio y diciembre. Abril, junio y septiembre son flojos',
      gastos_fijos: 'Pago 2,000 de alquiler, 1,200 de luz, agua y gas, y 2,000 a dos ayudantes',
      otras_deudas: 'No tengo otros préstamos',
      carga_familiar_mensual: 'En la casa gastamos unos 2,200 al mes',
      capital_trabajo: 'Quiero comprar una cocina industrial y más mesas antes del verano',
    },
  },
  {
    clave: 'bodega', nombre: 'Bodega · Moche', excel: '/plantillas/casos/bodega.xlsx',
    datos: {
      ...base, cliente_nombres: 'Cliente sintético de bodega', cliente_documento: '46125590', cliente_edad: 47, estado_civil: 'casado',
      negocio_nombre: 'Bodega demo', actividad: 'Bodega de abarrotes', ciiu: '4711', distrito: 'Moche',
      antiguedad_anios: 8, tiempo_sector_anios: 8, regimen: 'RUS', trabajadores: 1,
      monto: 7000, destino: 'Surtido de abarrotes y una congeladora', caso_demo: 'bodega',
    },
    referencias: [
      { fuente: 'proveedor', resultado: 'positiva', comentario: 'Distribuidor de bebidas: paga al contado.' },
      { fuente: 'vecino', resultado: 'positiva', comentario: 'Vecinos compran ahí hace 8 años.' },
    ],
    voluntad: 'Paga al contado a sus distribuidores; los vecinos lo conocen hace 8 años.',
    respuestas: {
      estacionalidad: 'Vendo parejo todo el año; en diciembre sube un poco por las fiestas',
      gastos_fijos: 'No pago alquiler porque es mi casa; unos 900 de luz, agua e internet',
      otras_deudas: 'No tengo otros préstamos',
      carga_familiar_mensual: 'En la casa gastamos unos 1,300 al mes',
      capital_trabajo: 'Es para surtir la bodega y comprar una congeladora',
    },
  },
  {
    clave: 'panaderia', nombre: 'Panadería · Laredo', excel: '/plantillas/casos/panaderia.xlsx',
    datos: {
      ...base, cliente_nombres: 'Cliente sintético de panadería', cliente_documento: '44871203', cliente_edad: 44, estado_civil: 'conviviente',
      negocio_nombre: 'Panadería demo', actividad: 'Panadería y pastelería', ciiu: '1071', distrito: 'Laredo',
      antiguedad_anios: 7, tiempo_sector_anios: 15, regimen: 'RUS', trabajadores: 2,
      monto: 10000, destino: 'Horno nuevo e insumos para la campaña de panetón', caso_demo: 'panaderia',
    },
    referencias: [
      { fuente: 'proveedor', resultado: 'positiva', comentario: 'Proveedor de harina: compra cada semana y paga puntual.' },
      { fuente: 'cliente', resultado: 'positiva', comentario: 'Bodegas de la zona le compran pan a diario.' },
    ],
    voluntad: 'Paga puntual la harina cada semana; las bodegas de la zona le compran a diario.',
    respuestas: {
      estacionalidad: 'Diciembre es el mes fuerte por el panetón; en julio también sube. El resto del año es parejo',
      gastos_fijos: 'Pago 700 de alquiler, 400 de luz y gas, y 1,000 al ayudante',
      otras_deudas: 'No tengo otros préstamos',
      carga_familiar_mensual: 'Gastamos unos 1,400 al mes en la casa',
      capital_trabajo: 'Es para un horno nuevo y para la harina de la campaña de panetón',
    },
  },
  {
    clave: 'ferreteria', nombre: 'Ferretería · Casa Grande', excel: '/plantillas/casos/ferreteria.xlsx',
    datos: {
      ...base, cliente_nombres: 'Cliente sintético de ferretería', cliente_documento: '42659931', cliente_edad: 50, estado_civil: 'casado',
      negocio_nombre: 'Ferretería demo', actividad: 'Ferretería y materiales de construcción', ciiu: '4752', distrito: 'Casa Grande',
      antiguedad_anios: 10, tiempo_sector_anios: 12, regimen: 'RER', trabajadores: 2,
      monto: 25000, destino: 'Stock de cemento y fierro para la temporada de obras', caso_demo: 'ferreteria',
    },
    referencias: [
      { fuente: 'proveedor', resultado: 'positiva', comentario: 'Distribuidor de cemento: le da crédito y paga a 30 días.' },
      { fuente: 'historial_crediticio', resultado: 'positiva', comentario: 'Pagó un crédito anterior sin atrasos.' },
    ],
    voluntad: 'Pagó un crédito anterior sin atrasos y cumple con su distribuidor a 30 días.',
    respuestas: {
      estacionalidad: 'De mayo a octubre se vende más porque la gente construye; de enero a marzo baja por las lluvias',
      gastos_fijos: 'Pago 1,000 de alquiler, 400 de luz y 1,200 a un ayudante',
      otras_deudas: 'Tengo una tarjeta de crédito, pago unos 300 al mes',
      carga_familiar_mensual: 'En la casa gastamos unos 2,000 al mes',
      capital_trabajo: 'Es para comprar cemento y fierro antes de la temporada de obras',
    },
  },
  {
    clave: 'confeccion', nombre: 'Confección de uniformes · El Porvenir', excel: '/plantillas/casos/confeccion.xlsx',
    datos: {
      ...base, cliente_nombres: 'Cliente sintético de confección', cliente_documento: '48230176', cliente_edad: 33, estado_civil: 'soltero',
      negocio_nombre: 'Taller de confección demo', actividad: 'Confección de uniformes escolares', ciiu: '1410', distrito: 'El Porvenir',
      antiguedad_anios: 3, tiempo_sector_anios: 6, regimen: 'RUS', trabajadores: 3,
      monto: 12000, destino: 'Telas y una máquina remalladora para la campaña escolar', caso_demo: 'confeccion',
    },
    referencias: [
      { fuente: 'proveedor', resultado: 'positiva', comentario: 'Proveedor de telas: paga contra entrega.' },
      { fuente: 'cliente', resultado: 'positiva', comentario: 'Dos colegios le encargan uniformes cada año.' },
    ],
    voluntad: 'Paga contra entrega a su proveedor de telas; dos colegios le encargan cada año.',
    respuestas: {
      estacionalidad: 'Enero, febrero y marzo son los fuertes por los uniformes escolares; de abril a octubre casi no hay pedidos',
      gastos_fijos: 'Pago 600 de alquiler, 300 de luz y 1,500 a las costureras',
      otras_deudas: 'No tengo otros préstamos',
      carga_familiar_mensual: 'Gasto unos 1,600 al mes',
      capital_trabajo: 'Es para comprar telas y una remalladora antes de la campaña escolar',
    },
  },
  {
    clave: 'mototaxi', nombre: 'Mototaxi · Salaverry', excel: '/plantillas/casos/mototaxi.xlsx',
    datos: {
      ...base, cliente_nombres: 'Cliente sintético de mototaxi', cliente_documento: '41987654', cliente_edad: 29, estado_civil: 'conviviente',
      negocio_nombre: 'Mototaxi demo', actividad: 'Servicio de mototaxi', ciiu: '4922', distrito: 'Salaverry',
      antiguedad_anios: 2, tiempo_sector_anios: 4, regimen: 'RUS', trabajadores: 1,
      monto: 6000, destino: 'Reparación de motor y llantas nuevas', caso_demo: 'mototaxi',
    },
    referencias: [
      { fuente: 'trabajo', resultado: 'positiva', comentario: 'La asociación de mototaxis confirma que trabaja ahí hace 2 años.' },
      { fuente: 'vecino', resultado: 'positiva', comentario: 'Vecinos lo conocen y lo contratan seguido.' },
    ],
    voluntad: 'La asociación de mototaxis confirma su trabajo diario hace 2 años.',
    respuestas: {
      estacionalidad: 'En verano, de enero a marzo, hay más carreras por la playa; en invierno baja un poco',
      gastos_fijos: 'Pago 300 a la asociación y 150 de SOAT y papeles al mes',
      otras_deudas: 'No tengo otros préstamos',
      carga_familiar_mensual: 'Gastamos unos 1,100 al mes en la casa',
      capital_trabajo: 'Es para reparar el motor y cambiar las llantas',
    },
  },
];
