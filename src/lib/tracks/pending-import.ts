/**
 * Files dropped on the map, handed over to the import page (/importer) across a client-side navigation.
 * Module state: it survives `router.push` (same JS context) and is consumed once by the importer.
 */
const TRACK_FILE = /\.(gpx|kml|kmz)$/i;

/** Keeps the track files (GPX, KML, KMZ) of a drop, by extension: browsers give no reliable MIME type for them. */
export function trackFiles<T extends { name: string }>(files: Iterable<T>): T[] {
  return Array.from(files).filter((f) => TRACK_FILE.test(f.name));
}

/** True when a drag carries files (and not a link or text dragged from the page). */
export function dragHasFiles(types: readonly string[] | DOMStringList | undefined): boolean {
  return !!types && Array.from(types as Iterable<string>).includes('Files');
}

let pending: File[] = [];

export function setPendingImport(files: File[]) {
  pending = files;
}

/** Returns the dropped files and forgets them: a reload of /importer starts empty. */
export function takePendingImport(): File[] {
  const out = pending;
  pending = [];
  return out;
}
