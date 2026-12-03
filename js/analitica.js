/*
 * Analítica con Umami Cloud (https://umami.is): sin cookies, sin banner de consentimiento.
 * El identificador de la web va en <meta name="umami-id"> de index.html.
 * Solo se carga en rafaroman.com, así las pruebas en local, en GitHub Actions
 * o en las vistas previas no cuentan como visitas.
 * Los clics en elementos con data-umami-event se cuentan solos como eventos.
 */

const ID_PENDIENTE = "PON-AQUI-EL-ID-DE-UMAMI";
const DOMINIO = "rafaroman.com";

export function iniciarAnalitica() {
  const id = document.querySelector('meta[name="umami-id"]')?.content.trim();
  if (!id || id === ID_PENDIENTE) return;
  if (location.hostname !== DOMINIO && location.hostname !== `www.${DOMINIO}`) return;
  if (document.querySelector("script[data-website-id]")) return;

  const script = document.createElement("script");
  script.defer = true;
  script.src = "https://cloud.umami.is/script.js";
  script.dataset.websiteId = id;
  script.dataset.domains = `${DOMINIO},www.${DOMINIO}`;
  document.head.append(script);
}
