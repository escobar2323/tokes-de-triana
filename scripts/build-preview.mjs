/**
 * Genera en .preview/ una copia estática de la web para publicarla como
 * vista previa (sin servidor): rutas relativas, modo "preview" y noindex.
 * Uso: npm run build:preview
 */
import { cp, readFile, writeFile, rm, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "public");
const out = path.join(root, ".preview");

const SEARCH_META =
  '<meta name="claude:search" content="Web de una peluquería y centro de estética de barrio en Sevilla, con servicios filtrables, sección de novias, galería, preguntas frecuentes, horario y formulario de cita que se envía por WhatsApp. Diseño editorial en marfil, negro y dorado.">';

// Restaura lo escrito en el formulario si la página se recarga por una nueva versión
const HOT_RESTORE = `<script type="module">const h=self.claude?.hot,$=i=>document.getElementById(i),v=e=>/checkbox|radio/.test(e.type)?e.checked:e.value,was={},t={},L=new Promise(r=>addEventListener('DOMContentLoaded',r)).then(()=>document.querySelectorAll('input,textarea,select').forEach(e=>{if(/^[cr]|-o/.test(e.type)||!/[^a-z](file|select-m.*|pass(wd|words?|code|phrase|port)?|pwd|[a-z]*(secret|token)|(api|private)[\\W_]*keys?|cc(n.*)?|(credit|debit)?card(n.*)?|cv[vc]|security[\\W_]*(code|num.*)|ssn|iban|pin(code)?|t?otp|(account|routing)[\\W_]*n(um(ber)?|o)|one-time)[^a-z]/i.test(['',e.type,e.id,e.name,e.autocomplete,e.ariaLabel,e.placeholder,e.labels?.[0]?.textContent,''].join().replace(/[A-Z]+/g,c=>' '+c)))was[e.id]=v(e)}));let n=0;for(const x of['keydown','pointerdown'])addEventListener(x,e=>e.isTrusted&&(n=0),true);addEventListener('input',e=>{t[e.target.id]=1;h?.snapshot(()=>({_:Object.keys(t).filter(i=>i in was&&$(i)).map(i=>[i,was[i],v($(i))]),n:n+1}))},true);h?.ready(async d=>{await L;if((n=d.n|0)<9)d._?.forEach(([i,a,b])=>{const e=$(i),c=e&&v(e);if(e&&was[i]===a&&c!==b)if(b===!!b)e.click();else if(e.value=b,e.value!==b)e.value=c;else for(const x of['input','change'])e.dispatchEvent(new Event(x,{bubbles:true}))})})</script>`;

function toRelative(html) {
  return html
    .replace(/(href|src|srcset|data-lightbox)="\/(img|css|js|fonts)\//g, '$1="$2/')
    .replace(/href="\/(privacidad|aviso-legal)(\.html)?"/g, 'href="$1.html"')
    .replace(/href="\/#/g, 'href="index.html#')
    .replace(/href="\/"/g, 'href="index.html"')
    .replace('<html lang="es">', '<html lang="es" data-mode="preview">')
    .replace(/<meta name="robots"[^>]*>\s*/g, "")
    .replace(/(<\/title>)/, `$1\n  ${SEARCH_META}\n  <meta name="robots" content="noindex">`);
}

await rm(out, { recursive: true, force: true });
await cp(src, out, { recursive: true });
await rm(path.join(out, "robots.txt"), { force: true });
await rm(path.join(out, "sitemap.xml"), { force: true });
await rm(path.join(out, "404.html"), { force: true });

for (const file of (await readdir(out)).filter((f) => f.endsWith(".html"))) {
  const full = path.join(out, file);
  let html = toRelative(await readFile(full, "utf8"));
  if (file === "index.html") html = html.replace("</body>", `  ${HOT_RESTORE}\n</body>`);
  await writeFile(full, html);
}

const cssPath = path.join(out, "css", "styles.css");
const css = (await readFile(cssPath, "utf8")).replace(/url\("\/fonts\//g, 'url("../fonts/');
await writeFile(cssPath, css);

console.log(`Vista previa generada en ${out}`);
