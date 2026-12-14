// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ChecklistPage } from './ChecklistPage';
import { itinerary } from '../lib/data';
afterEach(() => { cleanup(); localStorage.clear(); window.dispatchEvent(new StorageEvent('storage',{key:null})); });

it('opens gifts independently of itinerary, filters venues and keeps search and completion filters', () => {
  render(<MemoryRouter initialEntries={['/items?day=day-2&stop=day-2-stop-1']}><ChecklistPage days={itinerary}/></MemoryRouter>);
  fireEvent.click(screen.getByRole('button',{name:'🎁 伴手禮'}));
  expect(screen.queryByLabelText('日期')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:/^博多阪急（/}));
  expect(screen.getByRole('heading',{name:'博多阪急'})).toBeTruthy();
  expect(screen.getByText('砂糖奶油樹 炭火巧克力夾心餅乾')).toBeTruthy();
  expect(screen.queryByText('花福堂 博多草莓巧克力千層酥')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:/^DEITOS（/}));
  const search = screen.getByRole('searchbox');
  fireEvent.change(search,{target:{value:'花福堂'}});
  expect(screen.getByText('花福堂 博多草莓巧克力千層酥')).toBeTruthy();
  expect(screen.queryByText('砂糖奶油樹 炭火巧克力夾心餅乾')).toBeNull();
  fireEvent.click(screen.getAllByRole('checkbox')[0]);
  fireEvent.click(screen.getByRole('button',{name:'已完成'}));
  expect(screen.getAllByRole('article')).toHaveLength(1);
  fireEvent.click(screen.getByRole('button',{name:/^MING（/}));
  expect((search as HTMLInputElement).value).toBe('花福堂');
  expect(screen.queryByRole('article')).toBeNull();
});

it('shares completion across venues while showing each venue’s actual branch and unique totals', () => {
  render(<MemoryRouter initialEntries={['/items?scope=souvenir&q=Chocolate']}><ChecklistPage days={itinerary}/></MemoryRouter>);
  expect(screen.getByText('1 項未完成 · 共 1 項')).toBeTruthy();
  const amu = screen.getByRole('region',{name:'AMU PLAZA 博多'});
  const daimaru = screen.getByRole('region',{name:'大丸福岡天神店'});
  expect(within(amu).getAllByText(/📍 CHOCOLATE SHOP/)[0].textContent).toContain('博多の石畳店');
  expect(within(daimaru).getAllByText(/📍 CHOCOLATE SHOP/)[0].textContent).toContain('大丸福岡天神店');
  fireEvent.click(within(amu).getByRole('checkbox'));
  expect((within(daimaru).getByRole('checkbox') as HTMLInputElement).checked).toBe(true);
  expect(screen.getByText('0 項未完成 · 共 1 項')).toBeTruthy();
});
