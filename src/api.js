// Único punto de contacto con el servidor (las Lambdas) y manejo de la sesión.
const BASE = "https://re5gs22uz2.execute-api.sa-east-1.amazonaws.com";

// Lo que una pantalla recuerda al cambiar de pestaña (solo mientras la página sigue abierta)
export const memoria = {};

export const cerrarSesion = () => {
  delete memoria.reporte;
  ["username", "rol", "zona", "token"].forEach((k) => localStorage.removeItem(k));
};

// Rol de la sesión si el token no ha vencido (dura 12 h). La firma la valida el servidor.
export const sesion = () => {
  try {
    const datos = localStorage.getItem("token").split(".")[0].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(datos)).exp > Date.now() ? localStorage.getItem("rol") : null;
  } catch {
    return null;
  }
};

export async function api(ruta, cuerpo) {
  let res;
  try {
    res = await fetch(BASE + ruta, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(ruta !== "/login" && { Authorization: `Bearer ${localStorage.getItem("token")}` }),
      },
      body: JSON.stringify(cuerpo),
      // Solo el login se corta por tiempo: cortar un guardado podría duplicarlo al reintentar
      signal: ruta === "/login" ? AbortSignal.timeout?.(15000) : undefined,
    });
  } catch (err) {
    throw new Error(
      err.name === "TimeoutError"
        ? "La conexión está muy lenta. Intenta de nuevo."
        : "Sin conexión. Revisa tu internet e intenta de nuevo.",
    );
  }
  // Token vencido: volver al login
  if (res.status === 401 && ruta !== "/login") {
    cerrarSesion();
    window.location.assign("/");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const texto =
      res.status >= 500
        ? "El servidor tuvo un problema. Intenta de nuevo en un momento."
        : data.message || `El servidor respondió con un error (${res.status}).`;
    throw Object.assign(new Error(texto), { status: res.status });
  }
  return data;
}
