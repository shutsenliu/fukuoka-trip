// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { items, itinerary } from '../lib/data';
import { visibleChecklistItems } from '../lib/checklistVisibility';
import { MemoryRouter } from 'react-router-dom';
import { ChecklistPage } from './ChecklistPage';
import App from '../App';

afterEach(() => {
  cleanup(); localStorage.clear(); window.dispatchEvent(new StorageEvent('storage',{key:null}));
  window.location.hash = ''; vi.restoreAllMocks();
});

it('hides unchecked masks and toothpaste, retains checked products and never rewrites browser records', () => {
  const doneMask = items.find(item => item.id === 'pureal-caffeine-lift-mask')!;
  const pendingMask = items.find(item => item.id === 'lululun-hydra-ex-mask')!;
  const donePaste = items.find(item => item.id === 'clinica-pro-plus-whitening-95')!;
  const pendingPaste = items.find(item => item.id === 'apagard-premio')!;
  const records = JSON.stringify([doneMask.id,donePaste.id,'elixir-balancing-mizu-cream']);
  localStorage.setItem('fukuoka-trip-completed-items',records);
  window.dispatchEvent(new StorageEvent('storage',{key:null}));
  render(<MemoryRouter initialEntries={['/items?scope=drugstore']}><ChecklistPage days={itinerary}/></MemoryRouter>);
  expect(screen.getByText(doneMask.name)).toBeTruthy();
  expect(screen.getByText(donePaste.name)).toBeTruthy();
  expect(screen.queryByText(pendingMask.name)).toBeNull();
  expect(screen.queryByText(pendingPaste.name)).toBeNull();
  expect(items.filter(item => item.category === '面膜' || item.name.includes('牙膏')).every(item => item.completedOnly)).toBe(true);
  fireEvent.change(screen.getByRole('searchbox'),{target:{value:'Pureal'}});
  expect(screen.getAllByRole('article')).toHaveLength(1);
  expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(true);
  fireEvent.click(screen.getByRole('button',{name:'未完成'}));
  expect(screen.queryByRole('article')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'已完成'}));
  expect(screen.getByText(doneMask.name)).toBeTruthy();
  expect(localStorage.getItem('fukuoka-trip-completed-items')).toBe(records);
});

it('excludes unchecked archived products from the header count and preserves legacy completions', () => {
  vi.spyOn(window,'scrollTo').mockImplementation(() => {});
  const checked = 'pureal-caffeine-lift-mask';
  const legacy = JSON.stringify([checked]);
  localStorage.setItem('fukuoka-trip-purchased-items',legacy);
  window.dispatchEvent(new StorageEvent('storage',{key:null}));
  window.location.hash = '#/items?scope=drugstore&q=Pureal';
  render(<App/>);
  const expected = visibleChecklistItems(items,id => id === checked).filter(item => item.id !== checked).length;
  expect(screen.getByText(`${expected} 項待完成`)).toBeTruthy();
  expect(screen.getAllByRole('article')).toHaveLength(1);
  expect(screen.getByText('Pureal 咖啡因緊緻面膜')).toBeTruthy();
  expect(localStorage.getItem('fukuoka-trip-purchased-items')).toBe(legacy);
  expect(localStorage.getItem('fukuoka-trip-completed-items')).toBeNull();
});
