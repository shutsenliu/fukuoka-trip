// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { Timeline } from './Timeline';
import { itinerary } from '../lib/data';
afterEach(cleanup);
it('hides unconfirmed locations and removes the place panel from itinerary cards', () => {
  render(<MemoryRouter><Timeline day={itinerary[2]}/></MemoryRouter>);
  expect(screen.queryByText(/店家與導航/)).toBeNull();
  expect(screen.queryByText(/營業時間待確認/)).toBeNull();
  expect(screen.queryByText(/地圖查找/)).toBeNull();
});
it('shows exactly one destination button for travel to Dazaifu', () => {
  const {container} = render(<MemoryRouter><Timeline day={{...itinerary[3],stops:[itinerary[3].stops[0]]}}/></MemoryRouter>);
  const link = screen.getByRole('link',{name:'Google Maps 導航 ↗'});
  expect(screen.getAllByRole('link')).toHaveLength(1);
  const url = new URL(link.getAttribute('href')!);
  expect(url.searchParams.get('destination')).toBe('日本 福岡県太宰府市 太宰府駅');
  expect(url.searchParams.has('origin')).toBe(false);
  expect(container.querySelector('summary')?.textContent).toBe('詳細資訊');
});
it('keeps the confirmed hotel destination without showing a duplicate place card', () => {
  render(<MemoryRouter><Timeline day={{...itinerary[0],stops:[itinerary[0].stops.find(stop => stop.id === 'day-1-stop-11')!]}}/></MemoryRouter>);
  expect(screen.getAllByRole('link')).toHaveLength(1);
  const url = new URL(screen.getByRole('link').getAttribute('href')!);
  expect(url.searchParams.get('destination')).toContain('博多駅南1-11-11');
});
it('preserves airport bus details with one confirmed destination link', () => {
  const {container} = render(<MemoryRouter><Timeline day={{...itinerary[0],stops:[itinerary[0].stops.find(stop => stop.id === 'day-1-stop-3')!]}}/></MemoryRouter>);
  expect(container.querySelector('details')?.textContent).toContain('Airport Bus');
  const url = new URL(screen.getByRole('link').getAttribute('href')!);
  expect(url.searchParams.get('destination')).toBe('日本 福岡県福岡市 博多駅');
});
it('keeps complete pass instructions inside a collapsed detail section', () => {
  const stop = itinerary[0].stops.find(stop => stop.id === 'day-1-stop-2')!;
  const {container} = render(<MemoryRouter><Timeline day={{...itinerary[0],stops:[stop]}}/></MemoryRouter>);
  const details = container.querySelector('details')!;
  expect(details.open).toBe(false);
  expect(details.textContent).toContain('預約時使用的信用卡');
  expect(details.textContent).toContain('2026/12/13');
  expect(details.textContent).toContain('山陽新幹線');
  expect(details.querySelector('strong')).toBeTruthy();
  expect(details.textContent).not.toContain('依原行程與後續確認內容整理');
});

it('shows shared Hakata choices without fixed times and keeps day-specific checklist links', () => {
  render(<MemoryRouter><Timeline day={itinerary[1]}/></MemoryRouter>);
  const summary = screen.getByText('博多站路過選項 · 有空再逛／吃');
  expect(summary.closest('details')?.open).toBe(false);
  fireEvent.click(summary);
  const article = screen.getByRole('heading', { name: '博多站伴手禮・LeClerc（路過選項）' }).closest('article')!;
  expect(article.querySelector('.time')?.textContent).toBe('路過');
  expect(article.querySelector('a.buy-link')?.getAttribute('href')).toContain('day=day-2');
  expect(article.querySelector('a.buy-link')?.getAttribute('href')).toContain('stop=day-1-station-souvenirs');
});


it('keeps the booking number collapsed within dinner details', () => {
  const dinner = itinerary[4].stops.find(stop => stop.id === 'day-5-stop-14')!;
  render(<MemoryRouter><Timeline day={{...itinerary[4],stops:[dinner]}}/></MemoryRouter>);
  const concealed = screen.getByText('查看訂位編號').closest('details')!;
  expect(concealed.open).toBe(false);
  expect(concealed.textContent).toContain(dinner.bookingReference);
});


it('shows a flexible dinner without the previous fixed clock', () => {
  const dinner = itinerary[0].stops.find(s => s.id === 'day-1-stop-10')!;
  const {container} = render(<MemoryRouter><Timeline day={{...itinerary[0],stops:[dinner]}}/></MemoryRouter>);
  expect(container.querySelector('.time')?.textContent).toBe('彈性');
  expect(container.textContent).not.toContain('20:15');
  expect(container.textContent).toContain('便利商店');
});
