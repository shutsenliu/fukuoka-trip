import { expect, it } from 'vitest';
import { items } from './data';
import { groupSouvenirs, isSouvenir } from './souvenirVenues';

it('groups existing gifts by confirmed stores and retains every gift without adding goals', () => {
  const groups = groupSouvenirs(items);
  const ids = new Set(groups.flatMap(group => group.items.map(item => item.id)));
  expect([...ids].sort()).toEqual(items.filter(isSouvenir).map(item => item.id).sort());
  expect(groups.find(group => group.id === 'hankyu')?.items.map(item => item.id)).toEqual(expect.arrayContaining(['ivorish-financier','sugarbutter-sumibi-chocolat']));
  expect(groups.find(group => group.id === 'station-concourse')?.items.map(item => item.id)).toContain('pressbuttersand-amaou');
  expect(groups.find(group => group.id === 'ming')?.items.some(item => item.id === 'menbei-plain')).toBe(true);
  expect(groups.find(group => group.id === 'deitos')?.items.every(item => item.placeIds.includes('hanafukudo-deitos'))).toBe(true);
  expect(groups.some(group => group.items.some(item => item.convenienceStore || item.shoppingGroup === 'drugstore'))).toBe(false);
  expect(groups.filter(group => group.items.some(item => item.id === 'chocolateshop-strawberry-popcorn')).map(group => group.id)).toEqual(['amu']);
});

it('keeps an unmapped gift visible without inventing a shop', () => {
  const item = {...items.find(isSouvenir)!, id:'unmapped', placeIds:[]};
  const groups = groupSouvenirs([item]);
  expect(groups).toHaveLength(1);
  expect(groups[0].id).toBe('other');
  expect(groups[0].items).toEqual([item]);
});
