import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { BodyPhoto, Collection, Garment, Look, Profile } from "./types";

interface StyleLabDB extends DBSchema {
  garments: { key: string; value: Garment };
  looks: { key: string; value: Look };
  photo: { key: string; value: BodyPhoto };
  collections: { key: string; value: Collection };
  profile: { key: string; value: Profile };
  /** Finished AI pictures, so an outfit is only generated once. */
  tryons: { key: string; value: Blob };
}

let connection: Promise<IDBPDatabase<StyleLabDB>> | undefined;

/** Everything is kept in the browser's own database. Nothing is uploaded. */
export function db() {
  connection ??= openDB<StyleLabDB>("stylelab", 3, {
    async upgrade(d, from, _to, tx) {
      if (from < 1) {
        d.createObjectStore("garments", { keyPath: "id" });
        d.createObjectStore("looks", { keyPath: "id" });
        d.createObjectStore("photo");
      }
      if (from < 2) {
        d.createObjectStore("collections", { keyPath: "id" });
        d.createObjectStore("profile");
      }
      d.createObjectStore("tryons");
      if (from === 1) {
        // Version 1 had an illustrated sample closet. Keep the user's own things only.
        for await (const c of tx.objectStore("garments")) {
          if (c.value.id.startsWith("sample-")) await c.delete();
          else await c.update({ ...c.value, styles: [] });
        }
        for await (const c of tx.objectStore("looks"))
          await c.update({ ...c.value, garmentIds: ((c.value as { layers?: { garmentId: string }[] }).layers ?? []).map((l) => l.garmentId) });
      }
      if (from > 0) {
        // Earlier versions kept a built-in model where the user's own photo goes.
        const id = (await tx.objectStore("photo").get("current"))?.id;
        if (id && (id.startsWith("sample-") || id.startsWith("figure:"))) await tx.objectStore("photo").delete("current");
      }
    },
    blocking: () => location.reload(),
  });
  return connection;
}
