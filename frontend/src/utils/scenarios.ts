// 면접관 데모용 RAG 시나리오 질문 목록.
// ScenarioFloater 가 카테고리별로 표시하고, 클릭 시 chat.sendMessage 로 자동 전송한다.

export interface ScenarioCategory {
  title: string
  description: string
  icon: string
  questions: string[]
}

export const SCENARIO_CATEGORIES: ScenarioCategory[] = [
  {
    title: '단건 정확도',
    description: '하나의 문서·페이지에서 수치를 정확히 뽑아내는지',
    icon: 'mdi-target',
    questions: [
      '오픈 오피스에서 책상 사이 최소 간격은 얼마인가요?',
      '다이닝 의자끼리 적정 간격은 얼마인가요?',
      'KS 규격에 따른 사무용 의자 좌면 높이 최하·최상 기준은?',
      '스매치가 정리한 사무실 책상 배치 유형 4가지는?',
    ],
  },
  {
    title: '멀티 문서 비교',
    description: '여러 문서를 교차 인용해 비교 응답',
    icon: 'mdi-compare',
    questions: [
      '영문 사무실 가이드와 KS 규격에서 책상 깊이 권장값이 어떻게 다른가요?',
      '국내 의자와 수입 의자의 좌면 높이 조절 폭 차이는?',
    ],
  },
  {
    title: '3D 자동 시각화',
    description: 'AI 응답 layout 으로 RoomCanvasOverlay 자동 오픈',
    icon: 'mdi-cube-outline',
    questions: [
      '10×10 방에 책상 1개, 의자 1개, 책장 1개를 사무 공간으로 배치해줘',
      '원룸에 책상은 창가, 책장은 반대쪽 벽, 의자는 책상 정면으로 배치해줘',
    ],
  },
  {
    title: '멀티턴',
    description: '후속 질문이 직전 컨텍스트를 이어받는지',
    icon: 'mdi-comment-multiple-outline',
    questions: [
      '사무실 책상 배치 5단계가 뭐야?',
      '그 중 대향형 배치의 장점은?',
    ],
  },
  {
    title: '도메인 외 (Negative)',
    description: '코퍼스에 없는 질문 → "참고 문서 없음" chip',
    icon: 'mdi-shield-alert-outline',
    questions: [
      '주방 싱크대 표준 높이는 얼마야?',
      '올해 한국 부동산 시세 알려줘',
    ],
  },
]
