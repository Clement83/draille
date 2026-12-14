import { describe, expect, it } from 'vitest';
import { dragHasFiles, setPendingImport, takePendingImport, trackFiles } from '@/lib/tracks/pending-import';

describe('drop of track files on the map', () => {
  it('keeps GPX, KML and KMZ files whatever the case, drops the rest', () => {
    const files = [{ name: 'ride.GPX' }, { name: 'loop.kml' }, { name: 'a.kmz' }, { name: 'photo.jpg' }, { name: 'gpx' }];
    expect(trackFiles(files).map((f) => f.name)).toEqual(['ride.GPX', 'loop.kml', 'a.kmz']);
  });

  it('reacts only to drags that carry files', () => {
    expect(dragHasFiles(['Files'])).toBe(true);
    expect(dragHasFiles(['text/uri-list', 'text/plain'])).toBe(false);
    expect(dragHasFiles(undefined)).toBe(false);
  });

  it('hands the files over once: a second read is empty', () => {
    const f = new File(['<gpx/>'], 'ride.gpx');
    setPendingImport([f]);
    expect(takePendingImport()).toEqual([f]);
    expect(takePendingImport()).toEqual([]);
  });
});
