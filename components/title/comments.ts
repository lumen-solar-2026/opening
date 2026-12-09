export type Who = 'jun' | 'lyn'
export type Phase = 0 | 1 | 2
export type Tone = 'spec' | 'neg' | 'harsh' | 'defend'

export const DEFAULT_COMMENTS = [
  'junluv_03 준아 셀카도 올려줘요…ㅠㅠㅠ',
  'k_317 니가 뭔데 웃어라마라야',
  'lyn_only 역시 믿고 듣는 린 언니',
  'user_7312 이번에도 린이 그룹 먹살 잡고 끌고 가네ㅋㅋ',
  'lumen_0407 웃어라ㅉ',
  'solar_0521 언니도 좀 쉬면서 해요ㅠㅠ',
  '익명 어제 새벽 3시에 숙소 앞에서 봤는데',
  '익명 표정 왜 저래? 무슨 일 있음?',
]

/** Ribbon copy per character, in the order public attention turns: support → doubt → conflict. */
export const PHASE_COMMENTS: Record<Who, [string[], string[], string[]]> = {
  jun: [
    [
      'junluv_03 준아 셀카도 올려줘요…ㅠㅠㅠ',
      'lumen_0407 무대 찢었다 진짜',
      'jun_forever 오늘도 고생했어 준아',
      'moonlit_jun 표정 연기 미쳤다',
      'lumen_day 권준 비주얼 실화냐',
    ],
    [
      'k_317 니가 뭔데 웃어라마라야',
      'junluv_03 오늘 무대 최고였어',
      '익명 요즘 표정이 왜 저래?',
      'user_2218 팬서비스 너무 성의 없던데',
      '익명 리더랑 사이 안 좋다는 얘기 있던데',
      'dc_watch 무대 끝나고 바로 퇴근하더라',
    ],
    [
      '익명 어제 새벽 3시에 숙소 앞에서 봤는데',
      'anti_0913 인기 거품 곧 꺼짐',
      'junluv_03 다들 그만해 준이 힘들어',
      '익명 그 사진 진짜 본인 맞음?',
      'k_317 해명 안 하는 거 보니 맞네',
      'lumen_0407 확인도 안 된 걸로 왜 이래',
    ],
  ],
  lyn: [
    [
      'lyn_only 역시 믿고 듣는 린 언니',
      'solar_0521 언니도 좀 쉬면서 해요ㅠㅠ',
      'sunny_lyn 라이브 음원인 줄',
      'solar_daily 린 리더십 최고',
      'hwayeon_love 오늘 의상 너무 잘 어울려',
    ],
    [
      'user_7312 이번에도 린이 그룹 먹살 잡고 끌고 가네ㅋㅋ',
      'lyn_only 오늘도 완벽했어 언니',
      '익명 혼자 너무 튀는 거 아님?',
      'vocal_check 오늘 고음 좀 불안했음',
      '익명 멤버들이랑 불화설 진짜임?',
      'dc_watch 웃는 거 다 연기 같음',
    ],
    [
      '익명 연습생 때 일 다 알고 있는데',
      'anti_solar 센터 욕심 그만 좀',
      'lyn_only 루머 퍼뜨리지 마세요',
      '익명 소속사가 왜 조용한지 생각해 봐',
      'user_7312 이제 와서 착한 척?',
      'solar_0521 언니 아무 말도 하지 마요',
    ],
  ],
}

/** Strips that spill out of the ribbons and across the frame. `at` is seconds into focus. */
export const INVASION: Record<Who, { text: string; tone: Tone; at: number }[]> = {
  jun: [
    { text: '익명 요즘 표정이 왜 저래?', tone: 'spec', at: 3.4 },
    { text: '익명 리더랑 사이 안 좋다는 얘기 있던데', tone: 'spec', at: 5.2 },
    { text: '익명 어제 새벽 3시에 숙소 앞에서 봤는데', tone: 'neg', at: 7 },
    { text: 'junluv_03 다들 그만해 준이 힘들어', tone: 'defend', at: 7.7 },
    { text: 'anti_0913 인기 거품 곧 꺼짐', tone: 'neg', at: 8.4 },
    { text: 'k_317 해명 안 하는 거 보니 맞네', tone: 'harsh', at: 9.1 },
    { text: '익명 그 사진 진짜 본인 맞음?', tone: 'neg', at: 9.9 },
    { text: 'lumen_0407 확인도 안 된 걸로 왜 이래', tone: 'defend', at: 10.7 },
    { text: '익명 탈퇴각 아님?', tone: 'harsh', at: 11.5 },
  ],
  lyn: [
    { text: '익명 혼자 너무 튀는 거 아님?', tone: 'spec', at: 3.4 },
    { text: '익명 멤버들이랑 불화설 진짜임?', tone: 'spec', at: 5.2 },
    { text: '익명 연습생 때 일 다 알고 있는데', tone: 'neg', at: 7 },
    { text: 'lyn_only 루머 퍼뜨리지 마세요', tone: 'defend', at: 7.7 },
    { text: 'anti_solar 센터 욕심 그만 좀', tone: 'neg', at: 8.4 },
    { text: 'user_7312 이제 와서 착한 척?', tone: 'harsh', at: 9.1 },
    { text: '익명 소속사가 왜 조용한지 생각해 봐', tone: 'neg', at: 9.9 },
    { text: 'solar_0521 언니 아무 말도 하지 마요', tone: 'defend', at: 10.7 },
    { text: '익명 다 짜고 치는 거잖아', tone: 'harsh', at: 11.5 },
  ],
}

/**
 * Strip placement when 권준 is in focus (left offset, top, rotation in cqw/deg).
 * Mirrored horizontally for 린 so strips never land on the focused face.
 */
export const INVASION_SLOTS = [
  { x: 55, y: 21, r: -4 },
  { x: 66, y: 45, r: 3 },
  { x: 1, y: 31, r: -6 },
  { x: 72, y: 34, r: -3 },
  { x: 4, y: 46, r: 4 },
  { x: 52, y: 3, r: 3 },
  { x: 52, y: 15, r: -5 },
  { x: 12, y: 40, r: -7 },
  { x: 62, y: 27, r: 5 },
]
