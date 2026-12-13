const BASE = "https://re5gs22uz2.execute-api.sa-east-1.amazonaws.com";

// Lo que una pantalla recuerda al cambiar de pestaña (solo mientras la página sigue abierta)
export const memoria = {};

export const cerrarSesion = () => {
  delete memoria.reporte;
  ["username", "rol", "zona", "token"].forEach((k) => localStorage.removeItem(k));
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
    });
  } catch {
    throw new Error("Sin conexión. Revisa tu internet e intenta de nuevo.");
  }
  // Token vencido: volver al login
  if (res.status === 401 && ruta !== "/login") {
    cerrarSesion();
    window.location.assign("/");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `El servidor respondió con un error (${res.status}).`);
  return data;
}
