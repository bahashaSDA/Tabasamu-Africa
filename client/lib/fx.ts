/**
 * Marks slow devices (low memory / few CPU cores / data saver on) with the
 * "fx-lite" class on <html>, so heavy effects fall back to still versions.
 */
export function detectLowEndDevice() {
  if (typeof navigator === "undefined") return;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const lowMemory = nav.deviceMemory !== undefined && nav.deviceMemory <= 2;
  const fewCores =
    nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 2;
  const saveData = nav.connection?.saveData === true;
  if (lowMemory || fewCores || saveData) {
    document.documentElement.classList.add("fx-lite");
  }
}
