import type { CastId } from '@/components/title/cast'

export const RANK_IDS: CastId[] = ['liv', 'sora', 'jun', 'jihan', 'mia', 'lyn', 'nabi', 'eden']

const MODEL: Record<CastId, { base: number; rate: number }> = {
  liv: { base: 1021850, rate: 6500 },
  sora: { base: 984270, rate: 6000 },
  jun: { base: 905120, rate: 5500 },
  jihan: { base: 883410, rate: 5000 },
  mia: { base: 862440, rate: 4500 },
  lyn: { base: 841220, rate: 4000 },
  nabi: { base: 812300, rate: 3500 },
  eden: { base: 790140, rate: 3000 },
}

/** Deterministic vote curve with a stable ordering throughout the broadcast. */
export function votesAt(id: CastId, seconds: number) {
  const { base, rate } = MODEL[id]
  return Math.floor(base + rate * seconds + Math.sin(seconds * 1.9 + (base % 7)) * 700)
}

export const CHEERS: [string, string][] = [
  ['@sora_day', '소라 오늘 무대 너무 좋았어'],
  ['@moon_archive', '리브 투표 방금 100표 넣음!'],
  ['@stage_log', '준이 리더 믿고 투표했다'],
  ['@live_now', '지한 목소리 최고야 진짜'],
  ['@everyday', '미아 귀여워 ㅠㅠ 끝까지 응원'],
  ['@fan_voice', '린 오늘 컨디션 최고다'],
  ['@onair', '나비 무대 에너지 미쳤다'],
  ['@last_stage', '이든 춤선 봐 진짜'],
  ['@watching', '리브랑 소라 박빙이다 ㅋㅋ'],
  ['@vote_team', '다들 마지막까지 투표하자!'],
]

export const WHISPERS: [string, string][] = [
  ['@stage_log', '근데 방금 표정 좀 이상하지 않아?'],
  ['@live_now', '다들 어디까지 알고 있는 거야'],
  ['@onair', '저 웃음 진짜일까'],
  ['@watching', '아무도 말 안 해주네'],
]

export const TICKER_LINES = [
  '실시간 투표 진행 중',
  '리브 · 소라 박빙',
  '투표는 마지막 무대까지 이어집니다',
  '준 · 지한 · 이든 · 리브 / 린 · 소라 · 나비 · 미아',
  '지금 응원하는 아이돌에게 투표하세요',
]
