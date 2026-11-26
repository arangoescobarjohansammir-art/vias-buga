import { ESTADOS, ORDEN_ESTADOS, TIPOS } from "./catalogos.js";

// Fecha (en hora de Colombia) -> número de serie de Excel, independiente de la zona horaria
// del computador. Así la columna queda como fecha real: se puede filtrar y ordenar.
const FORMATO_FECHA = "yyyy-mm-dd";
function celdaFecha(iso) {
  if (!iso) return { t: "s", v: "" };
  const dia = new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Bogota" }); // AAAA-MM-DD
  const [a, m, d] = dia.split("-").map(Number);
  const serie = Math.round((Date.UTC(a, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000);
  return { t: "n", v: serie, z: FORMATO_FECHA };
}

// Los textos se escriben como celdas de texto (t: "s"): Excel nunca los interpreta como
// fórmulas, aunque la descripción de un reporte empiece por "=", "+", "-" o "@".
const texto = (valor) => ({ t: "s", v: String(valor ?? "") });
const numero = (valor) => (valor === null || valor === undefined || valor === "" ? texto("") : { t: "n", v: Number(valor) });

const COLUMNAS_REPORTES = [
  ["Ref", 10, (r) => texto(r.refCorta)],
  ["Tipo", 14, (r) => texto(TIPOS[r.tipo]?.etiqueta ?? r.tipo)],
  ["Estado", 15, (r) => texto(ESTADOS[r.estado]?.etiqueta ?? r.estado)],
  ["Barrio", 22, (r) => texto(r.barrio ?? "")],
  ["Comuna", 16, (r) => texto(r.comuna ?? "")],
  ["Descripción", 50, (r) => texto(r.descripcion ?? "")],
  ["Latitud", 11, (r) => numero(r.lat)],
  ["Longitud", 11, (r) => numero(r.lng)],
  ["Fecha de reporte", 16, (r) => celdaFecha(r.creadoEn)],
  ["Fecha de resolución", 18, (r) => celdaFecha(r.resueltoIso)],
  ["Días para resolver", 17, (r) => numero(r.diasParaResolver)],
  ["Cuadrilla", 18, (r) => texto(r.cuadrilla ?? "Sin asignar")],
  ["Apoyos", 9, (r) => numero(r.apoyos)],
];

function hojaReportes(XLSX, reportes) {
  const encabezado = COLUMNAS_REPORTES.map(([nombre]) => texto(nombre));
  const filas = reportes.map((r) => COLUMNAS_REPORTES.map(([, , valor]) => valor(r)));
  const hoja = XLSX.utils.aoa_to_sheet([encabezado, ...filas]);
  hoja["!cols"] = COLUMNAS_REPORTES.map(([, ancho]) => ({ wch: ancho }));
  hoja["!autofilter"] = {
    ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(filas.length, 1), c: COLUMNAS_REPORTES.length - 1 } }),
  };
  return hoja;
}

function hojaResumen(XLSX, reportes) {
  const total = reportes.length;
  const resueltos = reportes.filter((r) => r.estado === "resuelto");
  const conDias = resueltos.filter((r) => r.diasParaResolver !== null && r.diasParaResolver !== undefined);
  const promedio = conDias.length
    ? Math.round((conDias.reduce((s, r) => s + Number(r.diasParaResolver), 0) / conDias.length) * 10) / 10
    : null;

  const filas = [
    [texto("VíasBuga — Resumen de los reportes exportados")],
    [texto("Generado"), celdaFecha(new Date().toISOString())],
    [],
    [texto("Total de reportes"), numero(total)],
    [texto("Resueltos"), numero(resueltos.length)],
    [texto("Pendientes"), numero(total - resueltos.length)],
    [texto("Días promedio para resolver"), promedio === null ? texto("Sin datos") : numero(promedio)],
    [],
    [texto("Por tipo de daño"), texto("Reportes")],
    ...Object.entries(TIPOS)
      .map(([clave, { etiqueta }]) => [etiqueta, reportes.filter((r) => r.tipo === clave).length])
      .sort((a, b) => b[1] - a[1])
      .map(([etiqueta, n]) => [texto(etiqueta), numero(n)]),
    [],
    [texto("Por estado"), texto("Reportes")],
    ...ORDEN_ESTADOS.map((estado) => [texto(ESTADOS[estado].etiqueta), numero(reportes.filter((r) => r.estado === estado).length)]),
  ];
  const hoja = XLSX.utils.aoa_to_sheet(filas);
  hoja["!cols"] = [{ wch: 34 }, { wch: 14 }];
  return hoja;
}

// Construye el libro (sin descargarlo). Recibe la librería para poder probarla por separado.
export function construirLibroExcel(XLSX, reportes) {
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hojaResumen(XLSX, reportes), "Resumen");
  XLSX.utils.book_append_sheet(libro, hojaReportes(XLSX, reportes), "Reportes");
  return libro;
}

// Descarga los reportes como archivo .xlsx. SheetJS se carga solo al pulsar el botón
// (import dinámico), para que no pese en la carga inicial de la aplicación.
export async function descargarExcel(reportes, nombre = `reportes-viasbuga-${new Date().toISOString().slice(0, 10)}.xlsx`) {
  const XLSX = await import("xlsx");
  const libro = construirLibroExcel(XLSX, reportes);
  const bytes = XLSX.write(libro, { bookType: "xlsx", type: "array", compression: true });

  const url = URL.createObjectURL(
    new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
  );
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
