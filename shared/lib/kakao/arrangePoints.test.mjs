import assert from 'node:assert/strict';
import test from 'node:test';

import { arrangePoints } from './arrangePoints.ts';
import { MapPointTone } from './mapPoint.ts';

const at = (id, lng, tone = MapPointTone.DEFAULT) => ({
  id,
  position: { lat: 37.5, lng },
  label: '1억/41만',
  tone,
  accessibleName: id,
});
const far = { level: 8, metersPerPixel: 32 };
const near = { level: 3, metersPerPixel: 1 };
const list = { cluster: true, declutter: false };
const notice = { cluster: false, declutter: true };
const points = [at('a', 127), at('b', 127.0001), at('c', 127.0002), at('d', 127.5)];
const shape = ({ pins, clusters }) => ({
  pins: pins.map(({ id, tone }) => `${id}:${tone}`),
  clusters: clusters.map(({ ids, active }) => `${ids.join('')}:${active}`),
});

test('nothing is drawn until the view is known, so pins never flash all at once', () => {
  assert.deepEqual(arrangePoints(points, null, list), { pins: [], clusters: [] });
  assert.deepEqual(arrangePoints(points, null, notice), { pins: [], clusters: [] });
});

test('highlighting a notice keeps its places in the clusters and marks the cluster', () => {
  const { DEFAULT, ACTIVE } = MapPointTone;
  assert.deepEqual(shape(arrangePoints(points, far, list)), {
    pins: [`d:${DEFAULT}`],
    clusters: ['abc:false'],
  });
  const hovered = points.map((point) => ({ ...point, tone: ACTIVE }));
  assert.deepEqual(shape(arrangePoints(hovered, far, list)), {
    pins: [`d:${ACTIVE}`],
    clusters: ['abc:true'],
  });
});

test('close up every point has its own pin', () => {
  assert.equal(arrangePoints(points, near, list).pins.length, 4);
});

test('the chosen place keeps its label and the ones under it become dots', () => {
  const chosen = [at('a', 127), at('b', 127.0001, MapPointTone.ACTIVE)];
  assert.deepEqual(shape(arrangePoints(chosen, far, notice)), {
    pins: [`a:${MapPointTone.MUTED}`, `b:${MapPointTone.ACTIVE}`],
    clusters: [],
  });
});
