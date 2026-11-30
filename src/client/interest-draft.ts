type StoragePort = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};
const key = "become-interest-v1";
export function loadInterest(storage: StoragePort) {
  try {
    return (storage.getItem(key) || "").slice(0, 1000);
  } catch {
    return "";
  }
}
export function saveInterest(storage: StoragePort, text: string) {
  try {
    storage.setItem(key, text);
  } catch {}
}
export function clearInterest(storage: StoragePort) {
  try {
    storage.removeItem(key);
  } catch {}
}
