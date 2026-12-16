import theme from '../data/theme.json';
import comparisonData from '../data/comparisons.json';
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { TripItem } from '../types';
import { itemsForStop, itinerary, items, placesById } from './data';
describe('bundled relationships', () => {
  it('uses unique IDs and valid store references', () => {
    expect(new Set(items.map(item => item.id)).size).toBe(items.length);
    expect(itinerary).toHaveLength(6);
    for (const item of items) for (const id of item.placeIds) expect(placesById.has(id)).toBe(true);
    for (const day of itinerary) for (const stop of day.stops) {
      if (stop.placeId) expect(placesById.has(stop.placeId)).toBe(true);
      for (const id of stop.placeIds ?? []) expect(placesById.has(id)).toBe(true);
    }
    expect(itinerary[4].stops.map(stop => stop.id)).toEqual(expect.arrayContaining(['day-5-moma','day-5-stop-5','day-5-dacomecca']));
  });
});

describe('user-provided goals', () => {
  it('links the approved Yufuin food goals only to the assigned Day 3 stop', () => {
    const matches = itinerary.flatMap(day => day.stops.filter(stop => itemsForStop(stop).some(item => item.placeIds.some(id => placesById.get(id)?.area === '由布院'))).map(stop => ({day:day.day,stop})));
    expect(matches).toHaveLength(1);
    expect(matches[0].day).toBe(3);
    expect(matches[0].stop.name).toContain('湯之坪街道');
    expect(itemsForStop(matches[0].stop).map(item => item.id)).toEqual(['yufuin-milch-desserts','telato-matcha-gelato','5toku-matcha-latte','kichigo-karaage','cucuchi-montblanc','cucuchi-strawberry-daifuku','bspeak-p-roll','bspeak-earl-grey']);
    expect(itemsForStop({id:'test',startTime:'09:00',endTime:'10:00',name:'Milch',type:'行程',notes:''})).toEqual([]);
  });
});

describe('Dazaifu goals', () => {
  it('links the two approved foods to Day 4 street-food stop', () => {
    const stop = itinerary[3].stops.find(stop => stop.id === 'day-4-stop-5')!;
    expect(itemsForStop(stop).map(item => item.id)).toEqual(['dazaifu-tenzan-pudding','yasutake-umegaemochi']);
  });
});

describe('goal relationships', () => {
  it('collects both goal types and deduplicates backup places', () => {
    const source: TripItem[] = ['shopping','food'].map((type, i) => ({ id: `fixture-${i}`, name: '測試', type: type as TripItem['type'], category: '測試', priority: 3, image: '', notes: '', placeIds: ['hoka','beams'] }));
    const stop = { id: 'test', startTime: '09:00', endTime: '10:00', name: '測試', type: '行程', notes: '', placeIds: ['hoka','beams'] };
    expect(itemsForStop(stop,source)).toHaveLength(2);
    expect(itemsForStop({...stop, placeIds: []},source)).toEqual([]);
  });
});

describe('itinerary map audit', () => {
  it('gives every location or movement stop a curated map, without guessing activity titles', () => {
    // The optional dacō branch has no verified navigation destination yet.
    const noMapNeeded = new Set(['day-1-stop-1','day-1-stop-2','day-6-stop-1','day-6-stop-4','day-6-stop-6','day-5-daco']);
    for (const day of itinerary) for (const stop of day.stops) {
      if (noMapNeeded.has(stop.id)) expect(stop.maps).toBeUndefined();
      else expect(Boolean(stop.placeId || stop.placeIds?.length || stop.maps?.length)).toBe(true);
      for (const map of stop.maps ?? []) {
        expect(map.destination).toMatch(/^日本 /);
        expect(map.destination).not.toBe(stop.name);
      }
    }
  });
});

describe('approved Hakata shopping plan', () => {
  it('groups station souvenirs in Day 1 and keeps airside purchases in Day 6', () => {
    const day1 = itinerary[0];
    const hankyu = day1.stops.find(stop => stop.id === 'day-1-hankyu-souvenirs')!;
    const station = day1.stops.find(stop => stop.id === 'day-1-station-souvenirs')!;
    expect(itemsForStop(hankyu).map(item => item.id)).toEqual(['ivorish-financier','sugarbutter-amaou','amanberry-strawberry','sugarbutter-sumibi-chocolat']);
    expect(itemsForStop(station).map(item => item.id)).toEqual(['leclerc-caneles','hanafukudo-ichigo-langue','menbei-plain','hanafukudo-ichigo-millefeuille','itoking-hakata-pieou','itoking-fukuoka-ichigo-cookies','jiichiro-pudding','cheesetocake-cheesecake','imlily-hazelnut-butter','chocolateshop-strawberry-popcorn']);
    const airport = itinerary[5].stops.find(stop => stop.id === 'day-6-stop-5')!;
    expect(itemsForStop(airport).map(item => item.id)).toEqual(['butterbee-honey-chocolat','fukusaya-castella','tsukiji-chitose-tempura-senbei','chaoriya-gran-tea-crunch','chaoriya-hojicha-pie-sand','butler-butter-financier']);
    expect(airport.notes).toContain('出境手續後');
    const tenjin = itinerary[4].stops.find(stop => stop.id === 'day-5-stop-7')!;
    expect(itemsForStop(tenjin).some(item => item.id === 'butterstates-amaou-butter-sand')).toBe(false);
    expect(tenjin.detailMarkdown).toContain('mina 天神');
    expect(airport.detailMarkdown).toContain('12 月供應待確認');
    expect(station.optional).toBe(true);
    const imonne = itinerary[4].stops.find(stop => stop.id === 'day-5-imonne')!;
    expect(itemsForStop(imonne).map(item => item.id)).toEqual(['imonne-matcha-mochi']);
    expect(imonne.startTime).toBe('11:25');
    expect(items.find(item => item.id === 'butterbee-honey-chocolat')?.notes).toContain('供應待確認');
  });
  it('keeps the approved MoMA goal in Day 5 and unlocated LUSH off the itinerary', () => {
    const moma = itinerary[4].stops.find(stop => stop.id === 'day-5-moma')!;
    expect(itemsForStop(moma).map(item => item.id)).toEqual(['pampshade-bread-lamp']);
    expect(placesById.get('moma-fukuoka')?.navigationDestination).toContain('天神1-11-1');
    const lush = items.find(item => item.id === 'lush-sanrio-soap')!;
    expect(lush.placeIds).toEqual([]);
    expect(itinerary.flatMap(day => day.stops).some(stop => itemsForStop(stop).includes(lush))).toBe(false);
  });
  it('retains ordered non-overlapping times and real image assets', () => {
    for (const day of itinerary) {
      expect(new Set(day.stops.map(stop => stop.id)).size).toBe(day.stops.length);
      const fixed = day.stops.filter(stop => !stop.optional && !stop.flexibleTime);
      for (let index = 0; index < fixed.length; index++) {
        const stop = fixed[index];
        expect(stop.startTime).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
        expect(stop.endTime > stop.startTime).toBe(true);
        if (index) expect(stop.startTime >= fixed[index - 1].endTime).toBe(true);
      }
    }
    for (const item of items) expect(existsSync(`public/${item.image}`)).toBe(true);
    expect(existsSync(`public/${theme.heroImage}`)).toBe(true);
    for (const day of itinerary) {
      const art = theme.days.find(entry => entry.day === day.day);
      expect(art).toBeDefined();
      expect(existsSync(`public/${art!.image}`)).toBe(true);
    }
  });
});

describe('grouped protein comparison', () => {
  it('counts one goal with three illustrated candidates and keeps unverified shops out of the itinerary', () => {
    const grouped = items.filter(item => item.comparisonId === 'whey-protein');
    expect(grouped).toHaveLength(1);
    expect(grouped[0].placeIds).toEqual([]);
    expect(itinerary.flatMap(day => day.stops).flatMap(stop => itemsForStop(stop)).some(item => item.id === grouped[0].id)).toBe(false);
    expect(comparisonData[0].candidates).toHaveLength(3);
    for (const candidate of comparisonData[0].candidates) expect(existsSync(`public/${candidate.image}`)).toBe(true);
  });
});

it('keeps the revised dinners and Yufuin return independent of dinner reservations', () => {
  const first = itinerary[0];
  const third = itinerary[2];
  const kawa = first.stops.find(s => s.id === 'day-1-stop-10')!;
  expect(kawa.name).toContain('かわ屋');
  expect(kawa.startTime).toBe('20:15');
  const canal = first.stops.find(s => s.id === 'day-1-stop-8')!;
  expect(canal.startTime).toBe('16:45');
  expect(canal.endTime < kawa.startTime).toBe(true);
  expect(first.stops.find(s => s.id === 'day-1-stop-7')?.detailMarkdown).toContain('直接逛運河城');
  expect(third.stops.find(s => s.id === 'day-3-stop-4')?.startTime).toBe('15:40');
  const train = third.stops.find(s => s.id === 'day-3-stop-5')!;
  expect([train.startTime, train.endTime]).toEqual(['17:17','19:27']);
  const dinner = third.stops.find(s => s.id === 'day-3-stop-6')!;
  expect(dinner.name).toContain('不預訂');
  expect([dinner.startTime,dinner.endTime]).toEqual(['20:15','21:30']);
  expect(dinner.detailMarkdown).toContain('不需要為了晚餐提前離開由布院');
  expect(third.remindersMarkdown).not.toContain('20:00／20:15');
});

it('exchanges passes at Hakata after the bus and keeps Mojiko return flexible', () => {
  const stops = itinerary[0].stops;
  const busIndex = stops.findIndex(s => s.id === 'day-1-stop-3');
  const passIndex = stops.findIndex(s => s.id === 'day-1-stop-2');
  expect(passIndex).toBeGreaterThan(busIndex);
  expect(stops[passIndex].name).toContain('博多站');
  expect(stops[passIndex].detailMarkdown).toContain('12/13 回程 Sonic 48號');
  expect(stops[passIndex].detailMarkdown).toContain('08:20');
  expect(stops[passIndex].detailMarkdown).toContain('Sonic 7 號');
  expect(itinerary[1].stops.find(s => s.id === 'day-2-stop-1')?.startTime).toBe('08:20');
  expect(itinerary[1].stops.find(s => s.id === 'day-2-kokura-to-mojiko')?.endTime).toBe('09:40');
  expect(stops.find(s => s.id === 'day-1-stop-10')?.startTime).toBe('20:15');
});

it('replaces Day 5 Nintendo with morning souvenirs and keeps mina, walk-in bakeries and dinner', () => {
  const stops = itinerary[4].stops;
  const nintendo = stops.filter(s => s.id === 'day-5-nintendo');
  expect(nintendo).toHaveLength(0);
  expect(stops.find(s => s.id === 'day-1-hankyu-souvenirs')?.startTime).toBe('10:00');
  expect(stops.find(s => s.id === 'day-1-station-souvenirs')?.startTime).toBe('10:20');
  expect(JSON.stringify(itinerary)).not.toMatch(/哥吉拉|godzilla/);
  expect(itinerary[3].stops.find(s => s.id === 'day-5-nintendo')?.optional).toBe(true);
  const free = stops.find(s => s.id === 'day-5-stop-7')!;
  expect(free.detailMarkdown).toContain('UNIQLO');
  expect(free.detailMarkdown).toContain('3COINS');
  expect(free.detailMarkdown).toContain('球鞋店');
  const moma = stops.find(s => s.id === 'day-5-moma')!;
  expect(moma.optional).not.toBe(true);
  expect(moma.name).toContain('必買麵包燈');
  const parco = stops.find(s => s.id === 'day-5-stop-5')!;
  expect(parco.optional).not.toBe(true);
  expect(parco.endTime <= '12:00').toBe(true);
  expect(stops.some(s => /UPTOWN/.test(s.name))).toBe(false);
  expect(stops.find(s => s.id === 'day-5-lunch-flexible')?.placeId).toBe('kisuimaru-tenjin');
  expect(JSON.stringify(itinerary)).not.toMatch(/博多鐵人|ironman|GU 博多店|UNIQLO KITTE 博多店|3COINS AMU EST 博多店/);
  expect(stops.find(s => s.id === 'day-5-stop-10')?.startTime).toBe('17:00');
  expect(stops.find(s => s.id === 'day-5-stop-14')?.startTime).toBe('18:00');
  expect(stops.find(s => s.id === 'day-5-stop-14')?.name).toContain('弐');
});

it('uses the confirmed Yufuin no Mori tickets for both directions', () => {
  const day = itinerary[2];
  const outbound = day.stops.find(s => s.id === 'day-3-stop-1')!;
  const inbound = day.stops.find(s => s.id === 'day-3-stop-5')!;
  expect(outbound.startTime).toBe('09:17');
  expect(outbound.detailMarkdown).toContain('2 號車廂，8C、8D');
  expect(inbound.name).toContain('由布院之森 6 號');
  expect(inbound.detailMarkdown).toContain('4 號車廂，6A、6B');
  expect(JSON.stringify(itinerary)).not.toContain('由布號');
});

it('keeps Hakata shopping optional across returning days and goes to coffee after Day 1 lunch', () => {
  for (const day of itinerary.slice(0,5)) {
    const hankyu = day.stops.find(s => s.id === 'day-1-hankyu-souvenirs')!;
    expect(hankyu.optional).toBe(day.day !== 5);
    expect(day.stops.some(s => s.id === 'day-5-uniqlo')).toBe(false);
  }
  const fixed = itinerary[0].stops.filter(s => !s.optional);
  const lunch = fixed.findIndex(s => s.id === 'day-1-stop-5');
  expect(fixed[lunch+1].id).toBe('day-1-stop-6');
  expect(fixed[lunch+1].startTime).toBe('14:50');
  expect(fixed[lunch+2].startTime).toBe('15:10');
});


it('offers verified late Hakata shopping after the Day 2 return and Day 4 dinner', () => {
  for (const index of [1,3]) {
    const day = itinerary[index];
    const evening = day.stops.find(s => s.id === `day-${day.day}-evening-shopping`)!;
    expect(evening.placeIds).toEqual(expect.arrayContaining(['yodobashi-hakata','sugi-hakata-chikushi','daikoku-hakata-chikushi']));
    expect(evening.detailMarkdown).toContain('5-11');
    expect(evening.detailMarkdown).not.toMatch(/松本清|Cocokara/);
  }
  expect(itinerary[4].stops.find(s => s.id === 'day-5-lunch-flexible')?.name).toContain('喜水丸天神店');
});


it('keeps the corrected train connection and morning market, with the bus as fallback only', () => {
  const day = itinerary[1];
  const train = day.stops.find(s => s.id === 'day-2-stop-1')!;
  const local = day.stops.find(s => s.id === 'day-2-kokura-to-mojiko')!;
  expect(train.detailMarkdown).toContain('09:14');
  expect([local.startTime,local.endTime]).toEqual(['09:26','09:40']);
  expect(local.detailMarkdown).toContain('可使用JR北九州3日券');
  expect(day.stops.find(s => s.id === 'day-2-stop-4')?.startTime).toBe('10:20');
  const sightseeing = day.stops.find(s => s.id === 'day-2-shiokaze')!;
  expect([sightseeing.startTime,sightseeing.endTime]).toEqual(['14:20','14:30']);
  expect(sightseeing.detailMarkdown).toContain('西鐵公車74號（備案）');
  expect(day.stops.some(s => s.name.includes('公車'))).toBe(false);
  const dinner = itinerary[4].stops.find(s => s.id === 'day-5-stop-14')!;
  expect(dinner.bookingReference).toBeTruthy();
  expect(dinner.detailMarkdown).not.toContain(dinner.bookingReference!);
});


it('applies the five-day revision while retaining tickets and hiding flexible dinner clocks', () => {
  const kawaya = itinerary[0].stops.find(s => s.id === 'day-1-stop-10')!;
  expect(kawaya.flexibleTime).toBe(true);
  expect(kawaya.detailMarkdown).toContain('便利商店');
  const yufuin = itinerary[2].stops;
  const lake = yufuin.find(s => s.id === 'day-3-stop-4')!;
  expect([lake.startTime,lake.endTime]).toEqual(['15:40','16:15']);
  const wait = yufuin.find(s => s.id === 'day-3-station-rest')!;
  expect([wait.startTime,wait.endTime]).toEqual(['16:55','17:17']);
  const dinner = itinerary[3].stops.find(s => s.id === 'day-4-stop-7')!;
  expect(dinner.placeId).toBe('torimabushi-hakata');
  expect([dinner.startTime, dinner.endTime]).toEqual(['17:30','19:00']);
  expect(dinner.detailMarkdown).toContain('2人，已訂位');
  const shopping = itinerary[4].stops;
  expect(shopping.find(s => s.id === 'day-5-moma')?.endTime).toBe('12:15');
  expect(shopping.some(s => s.id === 'day-5-stop-6')).toBe(false);
  const mina = shopping.find(s => s.id === 'day-5-stop-7')!;
  expect([mina.startTime,mina.endTime]).toEqual(['13:45','16:30']);
  expect(JSON.stringify(itinerary[4])).not.toMatch(/已預訂|既有訂單|取貨/);
  expect(shopping.some(s => s.id === 'day-5-sugi')).toBe(false);
  const breakfast = itinerary[5].stops.find(s => s.id === 'day-6-stop-2')!;
  expect(breakfast.endTime).toBe('08:15');
  expect(breakfast.detailMarkdown).toContain('直接跳過');
  expect(itinerary[5].stops.find(s => s.id === 'day-6-stop-3')?.startTime).toBe('08:40');
});


it('keeps the latest December 16 shopping route and suppresses only that day’s shared Nintendo option', () => {
  const stops = itinerary[4].stops;
  expect(stops.some(s => s.id === 'day-5-nintendo')).toBe(false);
  expect(itinerary[1].stops.some(s => s.id === 'day-5-nintendo')).toBe(true);
  expect(stops.find(s => s.id === 'day-5-dacomecca')?.startTime).toBe('07:00');
  expect(stops.find(s => s.id === 'day-5-hotel-rest')?.startTime).toBe('08:30');
  const parco = stops.find(s => s.id === 'day-5-stop-5')!;
  expect([parco.startTime,parco.endTime]).toEqual(['10:45','11:30']);
  expect(parco.detailMarkdown).toContain('FREAK’S STORE：新館4F');
  const moma = stops.find(s => s.id === 'day-5-moma')!;
  expect(moma.startTime).toBe('11:30');
  expect(moma.detailMarkdown).toContain('SOLARIA PLAZA 5F');
  expect(stops.find(s => s.id === 'day-5-stop-7')?.detailMarkdown).toContain('BUTTER STATE’s');
  expect(stops.some(s => s.placeIds?.some(id => ['sugi-tenjin-1chome','drug-eleven-tenjin-kego'].includes(id)))).toBe(false);
  expect(stops.find(s => s.id === 'day-5-stop-14')?.bookingReference).toBe('SE8612128');
  expect(stops.find(s => s.id === 'day-5-stop-15')?.startTime).toBe('20:20');
});
