// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import type { ItineraryStop, TripItem } from '../types';
vi.mock('../lib/data', async importOriginal => {
  const actual = await importOriginal<typeof import('../lib/data')>();
  const fixtures: TripItem[] = [
    { id: 'fixture-shopping', name: '測試購物', type: 'shopping', category: '衣物', priority: 3, image: '', notes: '', placeIds: ['hoka','beams'] },
    { id: 'fixture-food', name: '測試小吃', type: 'food', category: '點心', priority: 3, image: '', notes: '', placeIds: ['hoka'] },
    { id: 'fixture-seven', name: '測試超商冰', type: 'food', category: '冰淇淋', priority: 3, image: '', notes: '', placeIds: [], convenienceStore: '7-ELEVEN' },
    { id: 'fixture-lawson', name: '測試超商泡芙', type: 'food', category: '甜點', priority: 3, image: '', notes: '', placeIds: [], convenienceStore: 'Lawson' },
    { id: 'fixture-any', name: '測試冷藏優格', type: 'food', category: '優格', priority: 3, image: '', notes: '', placeIds: [], convenienceStore: 'any' },
    { id: 'fixture-drugstore', name: '測試藥妝', type: 'shopping', shoppingGroup: 'drugstore', category: '保養品', priority: 3, image: '', notes: '', placeIds: [] },
    { id: 'fixture-protein', name: '測試乳清', type: 'shopping', category: '乳清蛋白', priority: 3, image: '', notes: '', placeIds: [], comparisonId: 'whey-protein' },
  ];
  return { ...actual, items: fixtures, itemsForStop: (stop: ItineraryStop) => actual.itemsForStop(stop,fixtures) };
});
import { ChecklistPage } from './ChecklistPage';
import { itinerary } from '../lib/data';
afterEach(() => { cleanup(); localStorage.clear(); window.dispatchEvent(new StorageEvent('storage',{ key: null })); });
it('filters shopping and food, day/stop and completed status without duplicate backup items', () => {
  render(<MemoryRouter initialEntries={['/items?day=day-5&stop=day-5-stop-7&category=已移除分類']}><ChecklistPage days={itinerary}/></MemoryRouter>);
  expect(screen.getByText('測試購物')).toBeTruthy(); expect(screen.getByText('測試小吃')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'🍡 美食'}));
  expect(screen.queryByText('測試購物')).toBeNull();
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button',{name:'已完成'}));
  expect(screen.getByText('測試小吃')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'未完成'}));
  expect(screen.queryByText('測試小吃')).toBeNull();
  expect(screen.queryByRole('button',{name:'重設篩選'})).toBeNull();
  expect(screen.queryByRole('button',{name:'✨ 體驗'})).toBeNull();
});

it('opens convenience goals from an itinerary filter, shows all chains and persists completion', () => {
  render(<MemoryRouter initialEntries={['/items?day=day-5&stop=day-5-stop-7&type=shopping&category=衣物']}><ChecklistPage days={itinerary}/></MemoryRouter>);
  fireEvent.click(screen.getByRole('button',{name:'🏪 超商／超市'}));
  expect(screen.getByText('測試超商冰')).toBeTruthy();
  expect(screen.getByText('測試超商泡芙')).toBeTruthy();
  expect(screen.getByText('測試冷藏優格')).toBeTruthy();
  expect(screen.getByText('🏪 超商／超市 · 路過再買')).toBeTruthy();
  expect(screen.queryByText('測試購物')).toBeNull();
  expect((screen.getByLabelText('日期') as HTMLSelectElement).disabled).toBe(true);
  expect(screen.queryByLabelText('超商品牌')).toBeNull();
  expect(screen.queryByText('🏪 路過再買 · 不綁日期或行程站點，供應以現場為準。')).toBeNull();
  fireEvent.click(screen.getAllByRole('checkbox')[1]);
  fireEvent.click(screen.getByRole('button',{name:'已完成'}));
  expect(screen.getByText('測試超商泡芙')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'未完成'}));
  expect(screen.queryByText('測試超商泡芙')).toBeNull();
  expect(screen.queryByRole('button',{name:'重設篩選'})).toBeNull();
});

it('places protein next to convenience, clears itinerary scope and removes it from subcategories', () => {
  const {container} = render(<MemoryRouter initialEntries={['/items?day=day-5&stop=day-5-stop-7&type=food']}><ChecklistPage days={itinerary}/></MemoryRouter>);
  expect(screen.queryByLabelText('細分類')).toBeNull();
  expect(screen.queryByRole('option',{name:'乳清蛋白'})).toBeNull();
  const button = screen.getByRole('button',{name:'🥤 乳清'});
  expect(button.previousElementSibling?.getAttribute('aria-label')).toBe('🏪 超商／超市');
  fireEvent.click(button);
  expect(container.querySelectorAll('article')).toHaveLength(1);
  expect(screen.getByRole('heading',{name:'比價與入手標準'})).toBeTruthy();
  expect(screen.queryByLabelText('細分類')).toBeNull();
  expect((screen.getByLabelText('日期') as HTMLSelectElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole('button',{name:'🏪 超商／超市'}));
  expect(screen.queryByRole('heading',{name:'比價與入手標準'})).toBeNull();
  const drugstore = screen.getByRole('button',{name:'💊 藥妝'});
  expect(drugstore.previousElementSibling?.getAttribute('aria-label')).toBe('🥤 乳清');
  fireEvent.click(drugstore);
  expect(drugstore.getAttribute('aria-pressed')).toBe('true');
  expect(container.querySelectorAll('article')).toHaveLength(1);
  expect(screen.getByText('測試藥妝')).toBeTruthy();
});

it('keeps drugstore items out of shopping and preserves completion when switching groups', () => {
  render(<MemoryRouter initialEntries={['/items?type=shopping']}><ChecklistPage days={itinerary}/></MemoryRouter>);
  expect(screen.getByText('測試購物')).toBeTruthy();
  expect(screen.queryByText('測試藥妝')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'💊 藥妝'}));
  expect(screen.getByText('測試藥妝')).toBeTruthy();
  expect(screen.queryByText('測試購物')).toBeNull();
  const card = screen.getByRole('article');
  expect(card.textContent).toContain('藥妝');
  expect(card.textContent).not.toContain('購物');
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button',{name:'🛍 購物'}));
  expect(screen.queryByText('測試藥妝')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'💊 藥妝'}));
  expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(true);
});


it('searches normalized keywords with existing scope and completion filters and clears only the query', () => {
  render(<MemoryRouter initialEntries={['/items?day=day-5&stop=day-5-stop-7&q=ＨＯＫＡ%20點心']}><ChecklistPage days={itinerary}/></MemoryRouter>);
  const search = screen.getByRole('searchbox', {name:'關鍵字搜尋'});
  expect(screen.getByText('測試小吃')).toBeTruthy();
  expect(screen.queryByText('測試購物')).toBeNull();
  expect(screen.getByText('1 項未完成 · 共 1 項')).toBeTruthy();
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button',{name:'未完成'}));
  expect(screen.queryByText('測試小吃')).toBeNull();
  expect(screen.getByText('找不到符合關鍵字與篩選條件的項目，請更換關鍵字或清除搜尋。')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'清除搜尋'}));
  expect((search as HTMLInputElement).value).toBe('');
  expect((screen.getByLabelText('日期') as HTMLSelectElement).value).toBe('day-5');
  expect((screen.getByLabelText('站點') as HTMLSelectElement).value).toBe('day-5-stop-7');
  expect(screen.getByText('測試購物')).toBeTruthy();
  expect(screen.queryByText('測試小吃')).toBeNull();
  fireEvent.change(search,{target:{value:'不存在的商品'}});
  expect(screen.queryByRole('article')).toBeNull();
});

it('keeps keyword search when switching to drugstore and matches product descriptions', () => {
  render(<MemoryRouter initialEntries={['/items?q=藥妝']}><ChecklistPage days={itinerary}/></MemoryRouter>);
  fireEvent.click(screen.getByRole('button',{name:'💊 藥妝'}));
  expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('藥妝');
  expect(screen.getByText('測試藥妝')).toBeTruthy();
  fireEvent.change(screen.getByRole('searchbox'),{target:{value:'  保養品  '}});
  expect(screen.getByText('測試藥妝')).toBeTruthy();
});


function SearchNavigationProbe() {
  const location = useLocation();
  const navigate = useNavigate();
  return <><output data-testid="search-location">{location.search}</output><button onClick={() => navigate('/items?q=點心')}>搜尋點心</button><button onClick={() => navigate(-1)}>回上一頁</button></>;
}

it('keeps Zhuyin preedit local until composition ends without interrupting focus or filters', () => {
  render(<MemoryRouter initialEntries={['/items?day=day-5&stop=day-5-stop-7&q=測試']}><ChecklistPage days={itinerary}/><SearchNavigationProbe/></MemoryRouter>);
  const input = screen.getByRole('searchbox') as HTMLInputElement;
  input.focus();
  const originalUrl = screen.getByTestId('search-location').textContent;
  fireEvent.compositionStart(input);
  for (const value of ['ㄒ','ㄒㄧ','測試小']) {
    fireEvent.change(input,{target:{value}});
    expect(input.value).toBe(value);
    expect(screen.getByTestId('search-location').textContent).toBe(originalUrl);
    expect(screen.getByText('測試購物')).toBeTruthy();
    expect(document.activeElement).toBe(input);
  }
  fireEvent.compositionEnd(input,{data:'測試小吃',target:{value:'測試小吃'}});
  fireEvent.change(input,{target:{value:'測試小吃'}});
  expect(screen.queryByText('測試購物')).toBeNull();
  expect(screen.getByText('測試小吃')).toBeTruthy();
  const params = new URLSearchParams(screen.getByTestId('search-location').textContent!);
  expect(params.get('q')).toBe('測試小吃');
  expect(params.get('day')).toBe('day-5');
  expect(document.activeElement).toBe(input);
  fireEvent.click(screen.getByRole('button',{name:'清除搜尋'}));
  expect(input.value).toBe('');
  expect(screen.getByText('測試購物')).toBeTruthy();
});

it('syncs the input with URL changes and back navigation after IME input', async () => {
  render(<MemoryRouter initialEntries={['/items?q=測試']}><ChecklistPage days={itinerary}/><SearchNavigationProbe/></MemoryRouter>);
  const input = screen.getByRole('searchbox') as HTMLInputElement;
  fireEvent.compositionStart(input);
  fireEvent.change(input,{target:{value:'ㄉ'}});
  fireEvent.compositionEnd(input,{target:{value:'購物'}});
  fireEvent.click(screen.getByRole('button',{name:'搜尋點心'}));
  expect(input.value).toBe('點心');
  fireEvent.click(screen.getByRole('button',{name:'回上一頁'}));
  await screen.findByText('測試購物');
  expect(input.value).toBe('購物');
});
