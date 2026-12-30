import { attrName, type ATTRS } from '../core/damage';
import { ATTR_COLOR } from './damageText';

type Shown = (typeof ATTRS)[number];

/** 属性の印。小さくても見分けられるよう、塗りの形だけで描く。24×24 */
const SHAPE: Record<Shown, string> = {
  // 弾頭と薬莢
  bullet: 'M12 2c3 3 4 6 4 9H8c0-3 1-6 4-9zM8 13h8v6H8zM7 20h10v2H7z',
  // 破裂
  blast: 'M12 1l2.500 6L20 4l-2.500 5.500L23 12l-5.500 2.500L20 20l-5.500-3L12 23l-2.500-6L4 20l2.500-5.500L1 12l5.500-2.500L4 4l5.500 3z',
  // 上から押し潰す
  gravity: 'M9 2h6v8h5l-8 8-8-8h5zM3 20h18v2.500H3z',
  // 刃が斜めに走る
  slash: 'M22 2C18 13 11 19 2 22 9 16 14 11 16 5zM9 3c0 4-2 6-6 8 2-3 3-5 3-7z',
  thunder: 'M14 1L4 14h6l-2 9L20 9h-7z',
  fire: 'M12 1c1 5 7 7 7 13.500A7 7 0 0 1 12 23a7 7 0 0 1-7-8.500C5 11 8 9 8 5c2 1 3 3 3 5 1.500-2 2-5 1-9z',
  // 六つの枝
  ice: 'M10.700 1h2.600v8.700l7.600-4.300 1.300 2.200L14.600 12l7.600 4.400-1.300 2.200-7.600-4.300V23h-2.600v-8.700l-7.600 4.300-1.300-2.200L9.400 12 1.800 7.600l1.300-2.200 7.600 4.300z',
};

export const attrIcon = (a: Shown) => `<i class="attr" style="--a:${ATTR_COLOR[a]}" role="img" aria-label="${attrName(a)}"><svg viewBox="0 0 24 24"><path d="${SHAPE[a]}"/></svg></i>`;
/** まだ見つけていない弱点 */
export const unknownIcon = '<i class="attr unknown" role="img" aria-label="まだ分からない弱点">？</i>';
