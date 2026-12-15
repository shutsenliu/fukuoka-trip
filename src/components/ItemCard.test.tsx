// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { TripItem, ItemType } from '../types';
import { items } from '../lib/data';
import { ItemCard } from './ItemCard';
import { itemLabels } from '../lib/itemLabels';
afterEach(() => { cleanup(); localStorage.clear(); window.dispatchEvent(new StorageEvent('storage', { key: null })); });
describe('trip goal completion', () => {
  for (const type of ['shopping','food'] as ItemType[]) {
    it(`renders and persists ${type} completion across backup places`, () => {
      const item: TripItem = { id: `test-${type}`, name: '測試目標', type, category: '測試', priority: 3, image: 'items/placeholder.svg', notes: '測試備註', placeIds: ['hoka','beams'] };
      const view = render(<MemoryRouter><ItemCard item={item}/></MemoryRouter>);
      expect(screen.getByText(`標記為${itemLabels[type].done}`)).toBeTruthy();
      fireEvent.click(screen.getByRole('checkbox'));
      expect(screen.getByText(itemLabels[type].done)).toBeTruthy();
      expect(JSON.parse(localStorage.getItem('fukuoka-trip-completed-items')!)).toContain(item.id);
      expect(screen.queryByRole('link')).toBeNull();
      fireEvent.click(screen.getByText('其他可買／吃到的地點（1）'));
      expect(screen.getByText('📍 BEAMS 福岡')).toBeTruthy();
      view.unmount();
      render(<MemoryRouter><ItemCard item={item}/></MemoryRouter>);
      expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(true);
    });
  }
  it('reads legacy purchase records without losing completion state', () => {
    localStorage.setItem('fukuoka-trip-purchased-items', JSON.stringify(['legacy']));
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    const item: TripItem = { id: 'legacy', name: '測試', type: 'food', category: '點心', priority: 3, image: 'items/placeholder.svg', notes: '', placeIds: ['fullfull'] };
    render(<MemoryRouter><ItemCard item={item}/></MemoryRouter>);
    expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole('checkbox'));
    expect(JSON.parse(localStorage.getItem('fukuoka-trip-completed-items')!)).toEqual([]);
  });
});

it('shows concise drugstore information without purchase channels', () => {
  const item = items.find(item => item.id === 'biore-deep-clay-face-wash')!;
  render(<MemoryRouter><ItemCard item={item}/></MemoryRouter>);
  expect(screen.getByText('藥妝',{exact:true})).toBeTruthy();
  expect(screen.queryByText('購物',{exact:true})).toBeNull();
  expect(screen.queryByText('購買通路')).toBeNull();
  expect(screen.queryByText('SUNDRUG（サンドラッグ）')).toBeNull();
  expect(screen.getByText('不需起泡的礦泥洗面乳，清潔黑頭與角栓污垢。')).toBeTruthy();
  expect(screen.queryByRole('link')).toBeNull();
});


it('labels the three reclassified souvenirs as purchases and preserves existing completion', () => {
  const ids = ['butler-butter-financier','sugarbutter-sumibi-chocolat','imlily-hazelnut-butter'];
  localStorage.setItem('fukuoka-trip-completed-items', JSON.stringify(ids));
  window.dispatchEvent(new StorageEvent('storage', { key: null }));
  const gifts = items.filter(item => ids.includes(item.id));
  expect(gifts).toHaveLength(3);
  expect(gifts.every(item => item.type === 'shopping')).toBe(true);
  render(<MemoryRouter>{gifts.map(item => <ItemCard key={item.id} item={item}/>)}</MemoryRouter>);
  expect(screen.getAllByText('伴手禮',{exact:true})).toHaveLength(3);
  expect(screen.queryByText('美食',{exact:true})).toBeNull();
  expect(screen.getAllByText('已購買',{exact:true})).toHaveLength(3);
  for (const checkbox of screen.getAllByRole('checkbox')) expect((checkbox as HTMLInputElement).checked).toBe(true);
  expect(items.some(item => item.id === 'kinokuniya-chili-shrimp-crackers')).toBe(false);
});

it('retains checked items and browser records after removing the eight requested snacks', () => {
  const removed = ['lawson-mochipuyo-milk','lawson-premium-roll','lawson-vanilla-cookie-choux','lawson-custard-pie-choux','lawson-godiva-melting-tart','lawson-morihan-choux','seven-nebaneba-tofu','seven-nama-chocolate'];
  expect(items.some(item => removed.includes(item.id))).toBe(false);
  const kept = items.find(item => item.id === 'seven-charcoal-chicken-thigh-salt-70')!;
  const records = JSON.stringify([kept.id, ...removed]);
  localStorage.setItem('fukuoka-trip-completed-items', records);
  window.dispatchEvent(new StorageEvent('storage', { key: null }));
  render(<MemoryRouter><ItemCard item={kept}/></MemoryRouter>);
  expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(true);
  expect(localStorage.getItem('fukuoka-trip-completed-items')).toBe(records);
});
