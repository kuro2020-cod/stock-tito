import db from '../database/db.js';

const DEFAULTS = {
  nombre_negocio: '',
  direccion: '',
  telefono: '',
  cuit: '',
  leyenda_pie: 'Gracias por su compra',
  mostrar_fecha: true,
  mostrar_hora: true,
  mostrar_cajero: true,
  mostrar_metodo_pago: true,
  mostrar_numero: true,
  ancho_mm: 80,
  imprimir_automatico: true
};

function asBool(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  const s = String(value).trim().toLowerCase();
  if (s === '1' || s === 'true' || s === 'si' || s === 'sí') return true;
  if (s === '0' || s === 'false' || s === 'no') return false;
  return fallback;
}

function recortar(value, max) {
  return String(value ?? '').trim().slice(0, max);
}

function etiquetaUsuario(authUser) {
  if (!authUser) return null;
  const label = [authUser.apellido, authUser.nombre].filter(Boolean).join(', ').trim();
  return label || authUser.usuario || null;
}

function mapRow(row) {
  if (!row) return { ...DEFAULTS };
  const ancho = Number(row.ancho_mm) === 58 ? 58 : 80;
  return {
    nombre_negocio: row.nombre_negocio || '',
    direccion: row.direccion || '',
    telefono: row.telefono || '',
    cuit: row.cuit || '',
    leyenda_pie: row.leyenda_pie || DEFAULTS.leyenda_pie,
    mostrar_fecha: Boolean(row.mostrar_fecha),
    mostrar_hora: Boolean(row.mostrar_hora),
    mostrar_cajero: Boolean(row.mostrar_cajero),
    mostrar_metodo_pago: Boolean(row.mostrar_metodo_pago),
    mostrar_numero: Boolean(row.mostrar_numero),
    ancho_mm: ancho,
    imprimir_automatico: Boolean(row.imprimir_automatico)
  };
}

export class ConfigTicket {
  static async get() {
    let row = await db.get('SELECT * FROM config_ticket WHERE id = 1');
    if (!row) {
      await db.run('INSERT INTO config_ticket (id) VALUES (1) ON CONFLICT (id) DO NOTHING');
      row = await db.get('SELECT * FROM config_ticket WHERE id = 1');
    }
    return mapRow(row);
  }

  static async guardar(data, actor = null) {
    const ancho = Number(data?.ancho_mm) === 58 ? 58 : Number(data?.ancho_mm) === 80 ? 80 : null;
    if (!ancho) throw new Error('El ancho del papel tiene que ser 58 u 80 mm');

    const nombre = recortar(data?.nombre_negocio, 80);
    if (!nombre) throw new Error('Indicá el nombre del negocio');

    const cfg = {
      nombre_negocio: nombre,
      direccion: recortar(data?.direccion, 120),
      telefono: recortar(data?.telefono, 40),
      cuit: recortar(data?.cuit, 20),
      leyenda_pie: recortar(data?.leyenda_pie, 160) || DEFAULTS.leyenda_pie,
      mostrar_fecha: asBool(data?.mostrar_fecha, true),
      mostrar_hora: asBool(data?.mostrar_hora, true),
      mostrar_cajero: asBool(data?.mostrar_cajero, true),
      mostrar_metodo_pago: asBool(data?.mostrar_metodo_pago, true),
      mostrar_numero: asBool(data?.mostrar_numero, true),
      ancho_mm: ancho,
      imprimir_automatico: asBool(data?.imprimir_automatico, true)
    };

    await db.run(
      `
      INSERT INTO config_ticket (
        id, nombre_negocio, direccion, telefono, cuit, leyenda_pie,
        mostrar_fecha, mostrar_hora, mostrar_cajero, mostrar_metodo_pago, mostrar_numero,
        ancho_mm, imprimir_automatico, actualizado_en, actualizado_por
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
      ON CONFLICT (id) DO UPDATE SET
        nombre_negocio = EXCLUDED.nombre_negocio,
        direccion = EXCLUDED.direccion,
        telefono = EXCLUDED.telefono,
        cuit = EXCLUDED.cuit,
        leyenda_pie = EXCLUDED.leyenda_pie,
        mostrar_fecha = EXCLUDED.mostrar_fecha,
        mostrar_hora = EXCLUDED.mostrar_hora,
        mostrar_cajero = EXCLUDED.mostrar_cajero,
        mostrar_metodo_pago = EXCLUDED.mostrar_metodo_pago,
        mostrar_numero = EXCLUDED.mostrar_numero,
        ancho_mm = EXCLUDED.ancho_mm,
        imprimir_automatico = EXCLUDED.imprimir_automatico,
        actualizado_en = CURRENT_TIMESTAMP,
        actualizado_por = EXCLUDED.actualizado_por
    `,
      [
        cfg.nombre_negocio,
        cfg.direccion,
        cfg.telefono,
        cfg.cuit,
        cfg.leyenda_pie,
        cfg.mostrar_fecha,
        cfg.mostrar_hora,
        cfg.mostrar_cajero,
        cfg.mostrar_metodo_pago,
        cfg.mostrar_numero,
        cfg.ancho_mm,
        cfg.imprimir_automatico,
        etiquetaUsuario(actor)
      ]
    );

    return this.get();
  }
}
