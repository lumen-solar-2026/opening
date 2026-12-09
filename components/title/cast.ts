import { publicAsset } from '@/lib/public-asset'
export const TITLE_PAIRS = [
  ['jun', 'lyn'],
  ['jihan', 'sora'],
  ['eden', 'nabi'],
  ['liv', 'mia'],
] as const

export type TitlePair = (typeof TITLE_PAIRS)[number]
export type CastId = TitlePair[number]
export type CastTone = 'lumen' | 'solar'

type Portrait = {
  name: string
  tone: CastTone
  imageSize: [number, number]
  placement: [left: number, top: number, width: number]
  face: [left: number, top: number, width: number, height: number]
}

export const CAST = {
  jun: { name: '권준', tone: 'lumen', imageSize: [471, 1550], placement: [9, 2.5, 27], face: [30, 1.6, 42, 10] },
  lyn: { name: '린', tone: 'solar', imageSize: [473, 1550], placement: [63, 1.5, 27], face: [26, 2, 42, 10] },
  jihan: { name: '유지한', tone: 'lumen', imageSize: [500, 1550], placement: [8.5, 2.2, 28.1], face: [32, 1.6, 42, 10] },
  sora: { name: '소라', tone: 'solar', imageSize: [508, 1617], placement: [62.9, 1.6, 27.4], face: [30, 1.7, 42, 10] },
  eden: { name: '이든', tone: 'lumen', imageSize: [686, 1637], placement: [4.5, 2.1, 36.4], face: [34, 1.6, 36, 10] },
  nabi: { name: '나비', tone: 'solar', imageSize: [522, 1550], placement: [61.7, 2.2, 28.9], face: [34, 2, 40, 10] },
  liv: { name: '리브', tone: 'lumen', imageSize: [469, 1550], placement: [9.6, 2.3, 26.4], face: [28, 1.8, 43, 10] },
  mia: { name: '미아', tone: 'solar', imageSize: [460, 1529], placement: [63.7, 2, 26.6], face: [28, 1.8, 44, 10] },
} satisfies Record<CastId, Portrait>

export function castAsset(id: CastId, kind: 'standing' | 'sns') {
  return publicAsset(`/img/${id}-${kind}.webp`)
}
