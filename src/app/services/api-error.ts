export function obtenerMensajeError(err: any): string {
  if (err?.status === 0) {
    return 'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.';
  }
  const cuerpo = err?.error;
  if (!cuerpo) {
    return 'Ocurrió un error inesperado.';
  }
  if (typeof cuerpo === 'string') {
    return cuerpo;
  }
  if (cuerpo.mensaje) {
    return cuerpo.mensaje;
  }
  const valores = Object.values(cuerpo);
  return valores.length ? String(valores[0]) : 'Ocurrió un error inesperado.';
}
