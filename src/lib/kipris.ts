/** KIPRIS(특허정보검색서비스) · Google Patents 링크와 검색식 보조 유틸 */

export const KIPRIS_SEARCH_URL = 'https://www.kipris.or.kr/khome/search/searchResult.do?tab=patent'
export const KIPRIS_HOME_URL = 'https://www.kipris.or.kr/khome/main.do'

/**
 * KIPRIS 는 검색을 POST 로 처리해 검색어를 주소에 실어 보낼 수 없습니다.
 * 그래서 검색 화면을 열고 검색식을 클립보드에 복사해 주는 방식으로 안내합니다.
 */
export function kiprisKeywordUrl(keyword: string): string {
  return KIPRIS_SEARCH_URL + `#keyword=${encodeURIComponent(keyword)}`
}

export function googlePatentsUrl(query: string): string {
  const q = query.trim()
  if (!q) return 'https://patents.google.com/?country=KR'
  return `https://patents.google.com/?q=${encodeURIComponent(q)}&country=KR&num=100`
}

export function englishQuery(keywordsEn: string[]): string {
  const list = keywordsEn.filter(Boolean)
  if (list.length === 0) return ''
  return list.map((k) => (k.includes(' ') ? `"${k}"` : k)).join(' OR ')
}

export function koreanQuery(keywordsKo: string[]): string {
  const list = keywordsKo.filter(Boolean)
  if (list.length === 0) return ''
  return list.map((k) => (k.includes(' ') ? `"${k}"` : k)).join(' OR ')
}
