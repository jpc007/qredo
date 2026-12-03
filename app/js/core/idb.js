// =====================================================================
// QREDO - Petite base interne du navigateur (IndexedDB)
// ---------------------------------------------------------------------
// - "kv"   : réglages qui ne tiennent pas en texte (lien vers le fichier
//            ou le dossier de sauvegarde choisi par l'utilisateur) ;
// - "docs" : images des documents médicaux (photo + vignette).
// Tout reste dans le téléphone. Fonctionne sur tous les navigateurs
// récents, iPhone compris.
// =====================================================================

const DB_NAME = 'qredo';
const DB_VERSION = 2; // v1 : "kv" seul ; v2 : + "docs"

let dbPromise = null;
function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
        if (!db.objectStoreNames.contains('docs')) db.createObjectStore('docs');
      };
      req.onsuccess = () => {
        const db = req.result;
        // Une autre page (nouvelle version de QREDO, autre onglet…) doit modifier ou supprimer
        // la base : on la libère tout de suite, sinon elle resterait bloquée indéfiniment.
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => reject(req.error);
    });
    dbPromise.catch(() => (dbPromise = null)); // nouvel essai la prochaine fois
  }
  return dbPromise;
}

/** Exécute fn(store) dans une transaction et renvoie le résultat de la requête. */
async function run(storeName, mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const req = fn(tx.objectStore(storeName));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const idbGet = (store, key) => run(store, 'readonly', (st) => st.get(key));
export const idbPut = (store, key, value) => run(store, 'readwrite', (st) => st.put(value, key));
export const idbDelete = (store, key) => run(store, 'readwrite', (st) => st.delete(key));
export const idbClear = (store) => run(store, 'readwrite', (st) => st.clear());
