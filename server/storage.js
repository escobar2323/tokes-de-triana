/**
 * Guarda cada solicitud como una línea JSON en data/citas.jsonl.
 * Es un respaldo sencillo; contiene datos personales (RGPD): no lo publiques
 * y bórralo periódicamente. Para más volumen, usar una base de datos.
 */
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dataDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const file = path.join(dataDir, "citas.jsonl");

export async function saveBooking(booking) {
  await mkdir(dataDir, { recursive: true });
  await appendFile(file, `${JSON.stringify(booking)}\n`, { encoding: "utf8", mode: 0o600 });
}
