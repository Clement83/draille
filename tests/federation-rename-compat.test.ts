import { describe, expect, it } from 'vitest';
import { Document, Event, Place } from '@fedify/vocab';
import { Temporal } from '@js-temporal/polyfill';
import { announcesFeature, isNamed, legacyName } from '@/lib/federation/nodeinfo';
import { EXT_NAME, parseEvent } from '@/lib/federation/outings';
import { announcesRides, isRideDocument, parseRideDocument, RIDE_NAME, RIDES_FEATURE } from '@/lib/federation/rides';
import { DUP_ID_PROPERTY, readDupId } from '@/lib/federation/dup-id';
import { PropertyValue } from '@fedify/vocab';

// Singletrack → Draille rename: we send `draille:*`, and still accept what an older server sends as `singletrack:*`.

const data = (obj: object) => new URL(`data:application/json;base64,${Buffer.from(JSON.stringify(obj)).toString('base64')}`);

describe('renaming to Draille: compatibility with the old names', () => {
  it('we send draille:* names', () => {
    expect(EXT_NAME).toBe('draille:outing');
    expect(RIDE_NAME).toBe('draille:ride');
    expect(RIDES_FEATURE).toBe('draille:rides');
    expect(legacyName('draille:ride')).toBe('singletrack:ride');
    expect(legacyName('other:x')).toBe('other:x');
  });

  it('isNamed accepts the current and the legacy name only', () => {
    expect(isNamed('draille:ride', 'draille:ride')).toBe(true);
    expect(isNamed('singletrack:ride', 'draille:ride')).toBe(true);
    expect(isNamed('singletrack:outing', 'draille:ride')).toBe(false);
    expect(isNamed(undefined, 'draille:ride')).toBe(false);
  });

  it('an event received with a singletrack:outing attachment is still read', async () => {
    const ext = { v: 1, level: 'enduro', ebike: 'no', visibility: 'invite', maxParticipants: 4, yesCount: 1, status: 'planned', track: null };
    const ev = new Event({
      id: new URL('https://old.example/ap/outings/1'), attribution: new URL('https://old.example/ap/users/paul'), name: 'Boucle',
      startTime: Temporal.Instant.fromEpochMilliseconds(Date.now() + 86_400_000),
      location: new Place({ latitude: 43.1, longitude: 6.2 }),
      attachments: [new Document({ name: 'singletrack:outing', mediaType: 'application/json', url: data(ext) })],
    });
    const back = await parseEvent(await Event.fromJsonLd(await ev.toJsonLd()));
    expect(back?.ext).toMatchObject({ level: 'enduro', ebike: 'no', maxParticipants: 4, yesCount: 1 });
  });

  it('a ride Document named singletrack:ride is recognised and parsed', async () => {
    const doc = new Document({
      id: new URL('https://old.example/ap/rides/1'), attribution: new URL('https://old.example/ap/users/paul'),
      replyTarget: new URL('https://a.example/ap/outings/o'), name: 'singletrack:ride', mediaType: 'application/json',
      url: data({ v: 1, distanceM: 1234, gainM: 10, movingSec: null, elapsedSec: 99 }),
    });
    expect(isRideDocument(doc)).toBe(true);
    expect(parseRideDocument(doc)).toMatchObject({ distanceM: 1234, eventUrl: 'https://a.example/ap/outings/o' });
  });

  it('a peer announcing the legacy singletrack:* features (software.name = singletrack) supports rides', () => {
    const old = { software: { name: 'singletrack', version: '0.9.0' }, metadata: { features: ['singletrack:rides', 'singletrack:join-link'] } };
    expect(announcesRides(old)).toBe(true);
    expect(announcesFeature(old, 'draille:join-link')).toBe(true);
    expect(announcesFeature({ metadata: { features: ['draille:rides'] } }, RIDES_FEATURE)).toBe(true);
    expect(announcesRides({ software: { name: 'mastodon' }, metadata: {} })).toBe(false);
  });

  it('a dup-id property named singletrack:dup-id is still read', async () => {
    const legacy = new PropertyValue({ name: 'singletrack:dup-id', value: 'abc' });
    const current = new PropertyValue({ name: DUP_ID_PROPERTY, value: 'def' });
    const iter = (xs: PropertyValue[]) => (async function* () { yield* xs; })();
    expect(await readDupId(iter([legacy]))).toBe('abc');
    expect(await readDupId(iter([current]))).toBe('def');
  });
});
