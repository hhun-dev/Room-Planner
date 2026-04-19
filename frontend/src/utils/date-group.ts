// 채팅 세션 사이드바 날짜 그룹화. ChatGPT/Claude UX 차용.

export interface DateGroup {
  key: string
  label: string
  order: number
}

const FIXED_ORDER: Record<string, number> = {
  today: 0,
  yesterday: 1,
  'this-week': 2,
  'last-week': 3,
  'this-month': 4,
}

export function dateGroupOf(iso: string, now: Date = new Date()): DateGroup {
  const d = new Date(iso)
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const thatMid = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diffDays = Math.floor((todayMid - thatMid) / 86_400_000)

  if (diffDays <= 0) return { key: 'today', label: '오늘', order: FIXED_ORDER.today }
  if (diffDays === 1) return { key: 'yesterday', label: '어제', order: FIXED_ORDER.yesterday }
  if (diffDays < 7) return { key: 'this-week', label: '이번 주', order: FIXED_ORDER['this-week'] }
  if (diffDays < 14) return { key: 'last-week', label: '지난 주', order: FIXED_ORDER['last-week'] }

  const sameYearMonth = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
  if (sameYearMonth) {
    return { key: 'this-month', label: '이번 달', order: FIXED_ORDER['this-month'] }
  }

  const y = d.getFullYear()
  const m = d.getMonth() + 1
  const key = `${y}-${String(m).padStart(2, '0')}`
  // 최근일수록 order 값이 작게: 현재 년월을 0으로 하여 과거로 갈수록 증가.
  const currentYm = now.getFullYear() * 12 + now.getMonth()
  const thatYm = y * 12 + (m - 1)
  const order = 100 + (currentYm - thatYm)    // 100부터 시작 → FIXED_ORDER(0~4) 보다 뒤
  return { key, label: `${y}년 ${m}월`, order }
}

export function groupByDate<T>(
  items: readonly T[],
  pickIso: (item: T) => string,
  now: Date = new Date(),
): Array<{ group: DateGroup; items: T[] }> {
  const map = new Map<string, { group: DateGroup; items: T[] }>()
  for (const item of items) {
    const g = dateGroupOf(pickIso(item), now)
    const entry = map.get(g.key) ?? { group: g, items: [] }
    entry.items.push(item)
    map.set(g.key, entry)
  }
  return [...map.values()].sort((a, b) => a.group.order - b.group.order)
}
