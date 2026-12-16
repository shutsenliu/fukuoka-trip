import type { TripItem } from '../types';

export const souvenirVenues = [
  { id: 'hankyu', name: '博多阪急', location: 'B1 食品館', placeIds: ['ivorish-hakata', 'sugarbutter-hakata', 'amanberry-hankyu'] },
  { id: 'ming', name: 'MING', location: '博多站 1F・マイング', placeIds: ['butterbee-ming', 'fukusaya-ming', 'fukutaro-ming', 'itoking-ming'] },
  { id: 'deitos', name: 'DEITOS', location: '博多站 1F・みやげもん市場', placeIds: ['hanafukudo-deitos'] },
  { id: 'ippin', name: 'いっぴん通り', location: '博多站 1F・含いっぴん西通り', placeIds: ['imlily-hakata', 'leclerc-hakata', 'jiichiro-hakata', 'cheesetocake-hakata'] },
  { id: 'station-concourse', name: '博多站改札外', location: 'JR博多站構內・不需進閘門', placeIds: ['pressbuttersand-hakata'] },
  { id: 'amu', name: 'AMU PLAZA 博多', location: '1F・CHOCOLATE SHOP 博多の石畳店', placeIds: ['chocolateshop-hakata-ishidatami'] },
  { id: 'hakataguchi', name: '博多口・銘品蔵', location: '博多站 1F・博多口側', placeIds: ['hakata-meihingura-hakataguchi'] },
  { id: 'daimaru', name: '大丸福岡天神店', location: '本館 B2 食品館', placeIds: ['butterstates-daimaru-tenjin', 'chocolateshop-daimaru-tenjin'] },
  { id: 'mitsukoshi', name: '福岡三越', location: 'B2 食品館', placeIds: ['brick-bake-bakers-mitsukoshi'] },
  { id: 'airport', name: '福岡機場國際線', location: '國際線3F・出境手續後', placeIds: ['fukuoka-international-duty-free', 'butler-fukuoka-airport', 'butterbee-fukuoka-international'] },
];

export function isSouvenir(item: TripItem) {
  return item.category === '伴手禮' && !item.convenienceStore && item.shoppingGroup !== 'drugstore';
}

export function groupSouvenirs(items: TripItem[]) {
  const gifts = items.filter(isSouvenir);
  const groups = souvenirVenues.map(venue => ({
    ...venue,
    items: gifts.filter(item => item.placeIds.some(id => venue.placeIds.includes(id))),
  })).filter(group => group.items.length);
  const unmapped = gifts.filter(item => !groups.some(group => group.items.some(gift => gift.id === item.id)));
  if (unmapped.length) groups.push({ id: 'other', name: '其他購買地點', location: '請查看各商品的地點資訊', placeIds: [], items: unmapped });
  return groups;
}
