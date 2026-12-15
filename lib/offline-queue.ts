// Bill photos taken with no signal wait here (IndexedDB) and are read when the phone is back online. Client-side only.
const open = () => new Promise<IDBDatabase>((res, rej) => {
  const r = indexedDB.open("al-queue", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("q", { autoIncrement: true });
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
const wrap = <T,>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export async function enqueue(file: Blob) {
  const db = await open();
  await wrap(db.transaction("q", "readwrite").objectStore("q").add(file));
}
export async function queued() {
  const db = await open();
  return (await wrap(db.transaction("q").objectStore("q").count())) as number;
}
/** Run `handle` on each waiting file, oldest first; a file leaves the queue only when `handle` returns true. */
export async function drain(handle: (f: Blob) => Promise<boolean>) {
  const db = await open();
  const keys = await wrap(db.transaction("q").objectStore("q").getAllKeys());
  let done = 0;
  for (const k of keys) {
    const f = (await wrap(db.transaction("q").objectStore("q").get(k))) as Blob | undefined;
    if (f && (await handle(f))) { await wrap(db.transaction("q", "readwrite").objectStore("q").delete(k)); done++; }
  }
  return done;
}
