import type { CastId, CastTone } from '@/components/title/cast'

export type Artist = {
  id: CastId
  name: string
  english: string
  realName?: string
  group: CastTone
  role: string
  birthday: string
  height: string
  scale: number
  comments: string[]
}

export const ARTISTS: Artist[] = [
  { id: 'jun', name: '권준', english: 'KWON JUN', group: 'lumen', role: '리더, 메인래퍼, 서브보컬', birthday: '1998.03.21', height: '180cm', scale: 1.04, comments: ['준의 무대는 언제나 믿고 봐요!', '오늘도 빛나는 우리 리더'] },
  { id: 'jihan', name: '유지한', english: 'JIHAN', group: 'lumen', role: '메인보컬', birthday: '2000.05.17', height: '178cm', scale: 1.04, comments: ['지한의 목소리를 오래 듣고 싶어요', '무대가 기다려져요!'] },
  { id: 'eden', name: '이든', english: 'EDEN', realName: '강현우', group: 'lumen', role: '메인댄서, 서브보컬', birthday: '2003.11.27', height: '181cm', scale: 1.04, comments: ['이든의 춤은 정말 멋져요', '항상 응원하고 있어요!'] },
  { id: 'liv', name: '리브', english: 'LIV', realName: '서지우', group: 'lumen', role: '리드댄서, 서브보컬', birthday: '2006.02.11', height: '175cm', scale: 1.04, comments: ['리브의 무대를 응원해요!', '오늘도 반짝반짝'] },
  { id: 'lyn', name: '린', english: 'LYN', realName: '박화연', group: 'solar', role: '리더, 메인보컬', birthday: '1999.07.12', height: '170cm', scale: 1.04, comments: ['린의 목소리는 언제나 특별해요', '우리 리더 최고!'] },
  { id: 'sora', name: '소라', english: 'SORA', realName: '하설아', group: 'solar', role: '서브보컬', birthday: '2004.08.23', height: '166cm', scale: 1.03, comments: ['소라의 다음 무대가 기대돼요!', '언제나 응원해요'] },
  { id: 'nabi', name: '나비', english: 'NABI', realName: '장윤아', group: 'solar', role: '메인래퍼, 리드댄서', birthday: '2001.12.12', height: '168cm', scale: 1.04, comments: ['나비의 무대 에너지가 좋아요!', '오늘도 멋진 무대 부탁해요'] },
  { id: 'mia', name: '미아', english: 'MIA', realName: '김민지', group: 'solar', role: '메인댄서, 서브보컬', birthday: '2006.06.18', height: '160cm', scale: 1.03, comments: ['미아의 춤을 보면 힘이 나요', '언제나 빛나는 미아!'] },
]
