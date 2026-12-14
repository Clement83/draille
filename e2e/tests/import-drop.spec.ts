import { expect, test } from '@playwright/test';

// Dropping a GPX file on the map opens the import page with the file already analysed.
const BLANK_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

type Win = { __explorerMap?: { isStyleLoaded(): boolean } };

const GPX = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="e2e" xmlns="http://www.topografix.com/GPX/1/1">
  <trk><name>e2e drop</name><trkseg>
    <trkpt lat="43.3000" lon="6.2000"><ele>100</ele></trkpt>
    <trkpt lat="43.3050" lon="6.2050"><ele>140</ele></trkpt>
    <trkpt lat="43.3100" lon="6.2120"><ele>180</ele></trkpt>
    <trkpt lat="43.3150" lon="6.2200"><ele>150</ele></trkpt>
  </trkseg></trk>
</gpx>`;

test('glisser un GPX sur la carte ouvre l’import avec la trace analysée', async ({ page }) => {
  await page.route(/tile\.opentopomap\.org/, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: BLANK_PNG }));
  await page.route(/elevation-tiles-prod/, (r) => r.abort());
  await page.addInitScript(() => { (window as unknown as { __E2E__: boolean }).__E2E__ = true; });
  await page.goto('/');
  await page.waitForFunction(() => !!(window as unknown as Win).__explorerMap?.isStyleLoaded(), undefined, { timeout: 60_000 });

  const dt = await page.evaluateHandle((xml) => {
    const d = new DataTransfer();
    d.items.add(new File([xml], 'e2e-drop.gpx', { type: 'application/gpx+xml' }));
    return d;
  }, GPX);
  const canvas = page.locator('.maplibregl-canvas');
  await canvas.dispatchEvent('dragenter', { dataTransfer: dt });
  await canvas.dispatchEvent('dragover', { dataTransfer: dt });
  await expect(page.getByText(/^(Importer la trace|Import the track)$/)).toBeVisible();
  await canvas.dispatchEvent('drop', { dataTransfer: dt });

  await expect(page).toHaveURL(/\/importer$/);
  await expect(page.getByLabel(/^(Nom|Name)$/)).toHaveValue('e2e drop', { timeout: 30_000 });
  await expect(page.getByRole('button', { name: /^(Enregistrer la trace|Save the route)$/ })).toBeVisible();
});
