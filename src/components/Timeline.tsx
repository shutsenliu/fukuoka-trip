import { EggMark } from './DoodleIcon';
import { ItineraryText } from './ItineraryText';
import { Link } from 'react-router-dom';
import type { TripDay, ItemType, ItineraryStop } from '../types';
import { itemLabels } from '../lib/itemLabels';
import { itemsForStop, placeIdsForStop, placesById } from '../lib/data';
import { useCompletedItems } from '../hooks/useCompletedItems';
import { stopDirectionsUrl } from '../lib/navigation';
export function Timeline({ day }: { day: TripDay }) {
  const { isCompleted } = useCompletedItems();
  const renderStop = (stop: ItineraryStop) => {
    const items = itemsForStop(stop);
    const pending = items.filter(item => !isCompleted(item.id)).length;
    const goals = (Object.keys(itemLabels) as ItemType[]).map(type => ({ type, count: items.filter(item => item.type === type && !isCompleted(item.id)).length })).filter(group => group.count);
    const places = placeIdsForStop(stop).flatMap(id => { const place = placesById.get(id); return place ? [place] : []; });
    const navigation = stopDirectionsUrl(stop,places);
    return <article className="timeline-row" key={`${day.id}-${stop.id}`}>
      <div className="time">{stop.optional ? <strong>路過</strong> : stop.flexibleTime ? <strong>彈性</strong> : <><strong>{stop.startTime}</strong><span>{stop.endTime}</span></>}</div>
      <div className={`card p-4 flex-1 min-w-0 ${items.length ? 'shopping-stop' : ''}`}>
        {!!items.length && <span className="eyebrow goal-eyebrow"><EggMark/>這站有心願</span>}
        <h3 className="text-lg font-semibold mt-1">{stop.name}</h3>
        {stop.optional && <p className="muted text-sm mt-2">{stop.notes}</p>}
        {(stop.detailMarkdown || stop.details?.length || stop.notes || stop.bookingReference) && <details className="stop-places itinerary-details"><summary>詳細資訊</summary><div className="mt-3">
          {stop.detailMarkdown ? <ItineraryText>{stop.detailMarkdown}</ItineraryText> : <div className="space-y-3">{stop.notes && <p className="whitespace-pre-line">{stop.notes}</p>}{stop.details?.map((detail,index) => <section key={`${detail.title}-${index}`}><h4 className="font-semibold">{detail.title}</h4><ul className="travel-steps">{detail.content.map((text,i) => <li key={i}>{text}</li>)}</ul></section>)}</div>}
          {stop.bookingReference && <details className="mt-3"><summary>查看訂位編號</summary><p className="mt-2">{stop.bookingReference}</p></details>}
        </div></details>}
        {!!items.length && <Link className="buy-link" to={`/items?${new URLSearchParams({day:day.id,stop:stop.id})}`}><span>{pending ? goals.map(group => `${itemLabels[group.type].icon} ${group.count} 項${itemLabels[group.type].goal}`).join(' · ') : '全部已完成'} · 查看清單</span><span aria-hidden="true">→</span></Link>}
        {navigation && <a className="button secondary mt-3" href={navigation} target="_blank" rel="noreferrer">Google Maps 導航 ↗</a>}

      </div>
    </article>;
  };
  const optional = day.stops.filter(stop => stop.optional);
  return <><div className="timeline">{day.stops.filter(stop => !stop.optional).map(renderStop)}</div>
    {!!optional.length && <details key={day.id} className="card p-4 mt-5 hakata-options"><summary>{day.day === 5 ? '其他順路選項 · 有空再逛／吃' : '博多站路過選項 · 有空再逛／吃'}</summary><div className="timeline mt-3">{optional.map(renderStop)}</div></details>}
  </>;
}
