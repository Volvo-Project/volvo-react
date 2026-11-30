// Convierte el error de axios en un texto para mostrar.
// El backend responde { "ERROR": "..." } o, si falla la validación, { campo: "mensaje" }.
export function mensajeError(error, porDefecto = "Ocurrió un error, intenta nuevamente") {
  const datos = error?.response?.data;
  if (datos?.ERROR) return datos.ERROR;
  if (datos && typeof datos === "object") {
    const primero = Object.values(datos).find((v) => typeof v === "string");
    if (primero) return primero;
  }
  if (error?.request && !error?.response) return "No se pudo conectar con el servidor";
  return porDefecto;
}
