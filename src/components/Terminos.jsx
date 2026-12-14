// Términos y condiciones de Impactos. Es pública: se puede leer sin iniciar sesión.
// Si cambia lo que la app guarda o el tiempo de la sesión, hay que actualizar este texto.
import { Link } from "react-router-dom";
import { Icono } from "./ui";

const SECCIONES = [
  [
    "1. La plataforma",
    "Impactos es una plataforma de registro de visitas comerciales. Permite a los vendedores registrar las visitas a sus clientes y a los administradores gestionar clientes, usuarios y reportes.",
  ],
  [
    "2. Aceptación",
    "Al iniciar sesión y usar Impactos aceptas estos términos. Si no estás de acuerdo, no uses la plataforma y habla con tu administrador.",
  ],
  [
    "3. Usuarios y contraseñas",
    "El acceso es solo para personas autorizadas por la empresa que administra la plataforma. Tu usuario y contraseña son personales: no los compartas. Avisa a tu administrador si crees que otra persona los conoce. Lo registrado con tu usuario se atribuye a ti.",
  ],
  [
    "4. Uso permitido",
    "Usa Impactos solo para el trabajo comercial. No está permitido registrar visitas falsas, alterar la ubicación, intentar acceder a información de otros sin permiso, ni copiar o divulgar los datos de los clientes.",
  ],
  [
    "5. Datos que se guardan",
    "Usuario, nombre, rol y zona; datos de los clientes (nombre, código, zona y fecha de la última visita); y de cada visita: cliente, tipo, observación, fecha, hora y la ubicación GPS del dispositivo. La ubicación se toma únicamente al guardar una visita. Los administradores pueden ver las visitas y su ubicación. Tu dispositivo conserva la sesión y el borrador de la visita que estás escribiendo.",
  ],
  [
    "6. Protección de datos personales",
    "Los datos se usan para la gestión y el seguimiento de las visitas comerciales y se almacenan en servidores de Amazon Web Services fuera de Colombia (Brasil). Según la Ley 1581 de 2012, puedes pedir conocer, actualizar, corregir o eliminar tus datos personales, o revocar tu autorización, ante la empresa que administra la plataforma.",
  ],
  [
    "7. Disponibilidad y responsabilidad",
    "La plataforma necesita conexión a internet y puede tener interrupciones por mantenimiento o fallas de terceros. No se garantiza que funcione sin errores ni de forma continua. Cada usuario responde por la veracidad de lo que registra.",
  ],
  [
    "8. Propiedad",
    "El software, el nombre y el diseño de Impactos pertenecen a su respectivo titular. Usar la plataforma no te da derecho a copiarlos, modificarlos ni venderlos.",
  ],
  [
    "9. Cambios y ley aplicable",
    "Estos términos pueden actualizarse; la versión vigente es la que aparece en esta página. Se rigen por las leyes de Colombia.",
  ],
];

const Terminos = () => (
  <div className="pantalla terminos">
    <header className="cabecera corta">
      <div className="barra">
        <Link to="/" className="redondo" aria-label="Volver">
          <Icono n="back" />
        </Link>
        <h1>Términos y condiciones</h1>
      </div>
    </header>
    <main className="hoja legal">
      {SECCIONES.map(([titulo, texto]) => (
        <section key={titulo}>
          <h2>{titulo}</h2>
          <p>{texto}</p>
        </section>
      ))}
    </main>
  </div>
);

export default Terminos;
