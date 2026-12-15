import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { TripDay } from '../types';
import { itemLabels } from '../lib/itemLabels';
import type { ItemType } from '../types';
import { itemsForStop, items, placesById } from '../lib/data';
import { useCompletedItems } from '../hooks/useCompletedItems';
import { DoodleIcon } from './DoodleIcon';
import { ItemCard } from './ItemCard';
import { groupSouvenirs, isSouvenir } from '../lib/souvenirVenues';
import { visibleChecklistItems } from '../lib/checklistVisibility';
export function ChecklistPage({ days }: { days: TripDay[] }) {
  const [params, setParams] = useSearchParams();
  const { isCompleted, clearCompleted } = useCompletedItems();
  const protein = params.get('scope') === 'protein' || (!params.has('scope') && params.get('category') === '乳清蛋白');
  const convenience = params.get('scope') === 'convenience';
  const drugstore = params.get('scope') === 'drugstore';
  const souvenir = params.get('scope') === 'souvenir';
  const venueId = params.get('venue') ?? 'all';
  const independent = convenience || protein || drugstore || souvenir;
  const dayId = independent ? 'all' : params.get('day') ?? 'all';
  const stopId = independent ? 'all' : params.get('stop') ?? 'all';
  const type = souvenir || protein || drugstore || params.get('type') === 'experience' ? 'all' : params.get('type') ?? 'all';
  const status = (params.get('status') === 'purchased' ? 'completed' : params.get('status')) ?? 'all';
  const selectedDay = days.find(day => day.id === dayId);
  const goalStops = selectedDay?.stops.filter(stop => itemsForStop(stop).length) ?? [];
  const selectedStop = selectedDay?.stops.find(stop => stop.id === stopId);
  const scopedItems = souvenir ? items.filter(isSouvenir) : drugstore ? items.filter(item => item.shoppingGroup === 'drugstore') : protein ? items.filter(item => item.comparisonId) : convenience ? items.filter(item => item.convenienceStore) : selectedStop ? itemsForStop(selectedStop) : selectedDay ? items.filter(item => selectedDay.stops.some(stop => itemsForStop(stop).some(product => product.id === item.id))) : items;
  const categoryItems = visibleChecklistItems(scopedItems, isCompleted).filter(item => (type === 'all' || item.type === type) && (independent || type !== 'shopping' || item.shoppingGroup !== 'drugstore'));
  const invalidSelection = (dayId !== 'all' && !selectedDay) || (stopId !== 'all' && !selectedStop);
  const query = params.get('q') ?? '';
  const [searchDraft, setSearchDraft] = useState(query);
  const composing = useRef(false);
  useEffect(() => {
    if (!composing.current) setSearchDraft(query);
  }, [query]);
  const venueGroups = groupSouvenirs(categoryItems);
  const selectedVenue = souvenir && venueId !== 'all' ? venueGroups.find(group => group.id === venueId) : undefined;
  const venueItems = souvenir && venueId !== 'all' ? selectedVenue?.items ?? [] : categoryItems;
  const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase();
  const keywords = normalize(query).trim().split(/\s+/).filter(Boolean);
  const searchedItems = venueItems.filter(item => {
    const text = normalize([item.name, item.category, item.notes, item.size, item.color, item.convenienceStore, ...item.placeIds.map(id => placesById.get(id)?.name), ...(souvenir ? venueGroups.filter(group => group.items.some(gift => gift.id === item.id)).map(group => group.name) : [])].filter(Boolean).join(' '));
    return keywords.every(keyword => text.includes(keyword));
  });
  function search(value: string) {
    if (value === query) return;
    const next = new URLSearchParams(params);
    if (value) next.set('q', value); else next.delete('q');
    setParams(next, { replace: true });
  }
  const filtered = invalidSelection ? [] : searchedItems.filter(item => (status === 'all' || (status === 'completed' ? isCompleted(item.id) : !isCompleted(item.id))));
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value === 'all') next.delete(key); else next.set(key, value);
    if (key === 'day') next.delete('stop');
    if (key === 'day' || key === 'stop') { next.delete('category'); next.delete('status'); }
    setParams(next);
  }
  return <>
    <div className="shopping-heading"><h1 className="sr-only">清單</h1><p className="muted">{invalidSelection ? '請重新選擇日期與站點' : `${searchedItems.filter(item => !isCompleted(item.id)).length} 項未完成 · 共 ${searchedItems.length} 項`}</p></div>
    <section className="card shopping-filters" aria-label="清單篩選">
      <div className="shopping-search"><label htmlFor="checklist-search">關鍵字搜尋</label><div className="coupon-search-input"><input id="checklist-search" type="search" placeholder="搜尋商品、品牌、店家或說明" value={searchDraft} onCompositionStart={() => { composing.current = true; }} onCompositionEnd={event => { composing.current = false; setSearchDraft(event.currentTarget.value); search(event.currentTarget.value); }} onChange={event => { const value = event.target.value; setSearchDraft(value); if (!composing.current && !(event.nativeEvent as InputEvent).isComposing) search(value); }}/>{searchDraft && <button className="button secondary" onClick={() => { composing.current = false; setSearchDraft(''); search(''); }}>清除搜尋</button>}</div></div>
      {!souvenir && <div className="shopping-selects">
        <label>日期<select value={dayId} disabled={independent} onChange={event => update('day', event.target.value)}><option value="all">全部日期</option>{days.map(day => <option key={day.id} value={day.id}>Day {day.day} · {day.date.slice(5).replace('-', '/')}</option>)}</select></label>
        <label>站點<select value={stopId} disabled={!selectedDay} onChange={event => update('stop', event.target.value)}><option value="all">{selectedDay ? '當天所有站點' : '先選日期'}</option>{goalStops.map(stop => <option key={stop.id} value={stop.id}>{stop.optional ? '路過選項' : stop.startTime} · {stop.name}</option>)}</select></label>
      </div>}
      <div className="filter-row type-filters" aria-label="項目類型"><button aria-pressed={!independent && type === 'all'} className={!independent && type === 'all' ? 'selected' : ''} onClick={() => { const next = new URLSearchParams(params); next.delete('scope'); next.delete('venue'); next.delete('chain'); next.delete('type'); next.delete('category'); setParams(next); }}>全部</button>{(Object.keys(itemLabels) as ItemType[]).map(value => <button key={value} aria-label={`${itemLabels[value].icon} ${itemLabels[value].name}`} className={!independent && type === value ? 'selected' : ''} aria-pressed={!independent && type === value} onClick={() => { const next = new URLSearchParams(params); next.set('type',value); next.delete('category'); next.delete('scope'); next.delete('venue'); next.delete('chain'); setParams(next); }}><DoodleIcon name={value}/>{itemLabels[value].name}</button>)}<button aria-label="🎁 伴手禮" aria-pressed={souvenir} className={souvenir ? 'selected' : ''} onClick={() => { const next = new URLSearchParams(params); for (const key of ['day','stop','type','category','chain','venue']) next.delete(key); next.set('scope','souvenir'); setParams(next); }}>🎁 伴手禮</button><button aria-label="🏪 超商／超市" aria-pressed={convenience} className={convenience ? 'selected' : ''} onClick={() => { const next = new URLSearchParams(params); for (const key of ['day','stop','type','category','chain','venue']) next.delete(key); next.set('scope','convenience'); setParams(next); }}><DoodleIcon name="convenience"/>超商／超市</button><button aria-label="🥤 乳清" aria-pressed={protein} className={protein ? 'selected' : ''} onClick={() => { const next = new URLSearchParams(params); for (const key of ['day','stop','type','category','chain','venue']) next.delete(key); next.set('scope','protein'); setParams(next); }}><DoodleIcon name="protein"/>乳清</button><button aria-label="💊 藥妝" aria-pressed={drugstore} className={drugstore ? 'selected' : ''} onClick={() => { const next = new URLSearchParams(params); for (const key of ['day','stop','type','category','chain','venue']) next.delete(key); next.set('scope','drugstore'); setParams(next); }}><DoodleIcon name="drugstore"/>藥妝</button></div>
      {souvenir && <div className="souvenir-venues"><p>依購買地點找伴手禮</p><div className="filter-row" aria-label="伴手禮購買地點"><button className={venueId === 'all' ? 'selected' : ''} aria-pressed={venueId === 'all'} onClick={() => update('venue','all')}>全部地點</button>{venueGroups.map(group => <button key={group.id} className={venueId === group.id ? 'selected' : ''} aria-pressed={venueId === group.id} onClick={() => update('venue',group.id)}>{group.name}（{group.items.length}）</button>)}</div></div>}
      <div className="filter-row purchase-filters" aria-label="完成狀態">{[['all','全部'],['pending','未完成'],['completed','已完成']].map(([value,label]) => <button key={value} className={status === value ? 'selected' : ''} aria-pressed={status === value} onClick={() => update('status',value)}>{label}</button>)}</div>
      {selectedDay && <div className="filter-actions"><Link to="/itinerary">← 返回行程</Link></div>}
    </section>
    {drugstore && <p className="shopping-context">💊 藥妝 · 查看想買的藥品、保養與美妝用品。</p>}
    {protein && <p className="shopping-context">🥤 乳清 · 比價與入手標準，現場比較後擇一購買。</p>}
    {selectedStop && <p className="shopping-context">Day {selectedDay?.day} · {selectedStop.startTime} · {selectedStop.name}</p>}
    {souvenir ? <div className="souvenir-groups">{groupSouvenirs(filtered).filter(group => venueId === 'all' || group.id === venueId).map(group => <section key={group.id} className="souvenir-group" aria-labelledby={`souvenir-${group.id}`}><div className="souvenir-group-heading"><h2 id={`souvenir-${group.id}`}>{group.name}</h2><p>{group.location} · {group.items.filter(item => !isCompleted(item.id)).length} 項未完成</p></div><div className="product-grid">{group.items.map(item => <ItemCard key={item.id} item={item} displayPlaceId={item.placeIds.find(id => group.placeIds.includes(id))}/>)}</div></section>)}</div> : <div className="product-grid">{filtered.map(item => <ItemCard key={item.id} item={item}/>)}</div>}
    {!filtered.length && <p className="card p-8">{drugstore && !scopedItems.length ? '藥妝清單還是空白，提供商品圖片或名稱後，就會加入這裡。' : !items.length ? '清單還是空白，提供圖片或指定想買、想吃的內容後，就會加入這裡。' : selectedDay && !scopedItems.length ? '這一天尚未加入想買或想吃的項目。' : query.trim() ? '找不到符合關鍵字與篩選條件的項目，請更換關鍵字或清除搜尋。' : '目前沒有符合條件的項目，換個日期、站點或篩選看看。'}</p>}

    <p className="muted my-6">完成記錄只保存在此瀏覽器，不會同步到其他裝置。清除瀏覽器資料也會清除記錄。</p><button className="button secondary" onClick={() => { if (window.confirm('清除所有完成標記？')) clearCompleted(); }}>清除完成標記</button>
  </>;
}
