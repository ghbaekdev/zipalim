/** 2026-12-27에 운영에 게시된 정리 결과에서 소득 구간만 옮긴 값 */
export const incomeNotices = {
  'rent-21693': {
    facts: {
      tenure: '월세',
      targetGroups: [
        '대학생',
        '청년',
        '신혼부부',
        '예비신혼부부',
        '한부모가족',
        '고령자',
        '수급자·차상위',
      ],
      income: [
        {
          label: '대학생 계층',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 6452897, 3: 8168429 },
        },
        {
          label: '청년 계층',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 6452897, 3: 8168429 },
        },
        {
          label: '신혼부부·한부모가족 계층',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 6452897, 3: 8168429 },
        },
        {
          label: '신혼부부·한부모가족 계층 맞벌이',
          percent: 120,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7626151, 3: 9802115 },
        },
        {
          label: '고령자 계층',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 6452897, 3: 8168429 },
        },
      ],
    },
    tracks: [
      { requiresAny: [], incomeLabels: ['대학생 계층'] },
      { requiresAny: ['미혼 청년'], incomeLabels: ['청년 계층'] },
      {
        requiresAny: ['신혼부부', '예비신혼부부', '한부모가족'],
        incomeLabels: ['신혼부부·한부모가족 계층', '신혼부부·한부모가족 계층 맞벌이'],
      },
      { requiresAny: ['고령자'], incomeLabels: ['고령자 계층'] },
      { requiresAny: [], incomeLabels: [] },
    ],
  },
  'rent-21698': {
    facts: {
      tenure: '월세',
      targetGroups: ['신혼부부', '예비신혼부부', '한부모가족'],
      income: [
        {
          label: '100% 이하',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 8168429 },
        },
        {
          label: '110% 이하(2인 가구 등)',
          percent: 110,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 6452897, 3: 8985272 },
        },
        {
          label: '맞벌이 120% 이하',
          percent: 120,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7039524, 3: 9802115 },
        },
        {
          label: '맞벌이 130% 이하(2인 가구 등)',
          percent: 130,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7626151, 3: 10618958 },
        },
        {
          label: '맞벌이 출산자녀 가산 140% 이하',
          percent: 140,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 11435801 },
        },
      ],
    },
    tracks: [
      {
        requiresAny: ['신혼부부', '예비신혼부부', '한부모가족'],
        incomeLabels: [
          '100% 이하',
          '110% 이하(2인 가구 등)',
          '맞벌이 120% 이하',
          '맞벌이 130% 이하(2인 가구 등)',
          '맞벌이 출산자녀 가산 140% 이하',
        ],
      },
      {
        requiresAny: ['신혼부부', '예비신혼부부', '한부모가족'],
        incomeLabels: [
          '100% 이하',
          '110% 이하(2인 가구 등)',
          '맞벌이 120% 이하',
          '맞벌이 130% 이하(2인 가구 등)',
          '맞벌이 출산자녀 가산 140% 이하',
        ],
      },
    ],
  },
  'lh-2015122300021202': {
    facts: {
      tenure: '월세',
      targetGroups: ['신혼부부', '예비신혼부부', '신생아가구', '한부모가족'],
      income: [
        {
          label: '소득 70% 이하',
          percent: 70,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 4693016, 3: 5717900 },
        },
        {
          label: '맞벌이 소득 90% 이하',
          percent: 90,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 5866270, 3: 7351586 },
        },
      ],
    },
    tracks: [],
  },
  'sh-315160': {
    facts: {
      tenure: '전세',
      targetGroups: ['신혼부부', '예비신혼부부'],
      income: [
        {
          label: '전용면적 60㎡ 이하 120% 이하',
          percent: 120,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7039524, 3: 9802115 },
        },
        {
          label: '전용면적 60㎡ 이하 맞벌이 180% 이하',
          percent: 180,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 10559286, 3: 14703172 },
        },
        {
          label: '전용면적 60㎡ 초과 150% 이하',
          percent: 150,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 8799405, 3: 12252644 },
        },
        {
          label: '전용면적 60㎡ 초과 맞벌이 200% 이하',
          percent: 200,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 11732540, 3: 16336858 },
        },
      ],
    },
    tracks: [
      {
        requiresAny: ['신혼부부', '예비신혼부부'],
        incomeLabels: ['전용면적 60㎡ 이하 120% 이하', '전용면적 60㎡ 이하 맞벌이 180% 이하'],
      },
      {
        requiresAny: ['신혼부부', '예비신혼부부'],
        incomeLabels: ['전용면적 60㎡ 초과 150% 이하', '전용면적 60㎡ 초과 맞벌이 200% 이하'],
      },
    ],
  },
  'sale-1539': {
    facts: {
      tenure: '분양',
      targetGroups: [
        '일반',
        '다자녀',
        '신혼부부',
        '예비신혼부부',
        '한부모가족',
        '신생아가구',
        '고령자',
        '기타',
      ],
      income: [
        {
          label: '생애최초 특별공급 우선공급',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 7533763 },
        },
        {
          label: '생애최초 특별공급 우선공급 맞벌이',
          percent: 120,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 9040516 },
        },
        {
          label: '생애최초 특별공급 일반공급',
          percent: 130,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 9793892 },
        },
        {
          label: '생애최초 특별공급 일반공급 맞벌이',
          percent: 140,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 10547268 },
        },
        {
          label: '생애최초 특별공급 추첨공급',
          percent: 130,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 9793892 },
        },
        {
          label: '생애최초 특별공급 추첨공급 맞벌이',
          percent: 200,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 15067526 },
        },
        {
          label: '신혼부부 특별공급 우선공급',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 7533763 },
        },
        {
          label: '신혼부부 특별공급 우선공급 맞벌이',
          percent: 120,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 9040516 },
        },
        {
          label: '신혼부부 특별공급 일반공급',
          percent: 130,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 9793892 },
        },
        {
          label: '신혼부부 특별공급 일반공급 맞벌이',
          percent: 140,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 10547268 },
        },
        {
          label: '신혼부부 특별공급 추첨공급',
          percent: 130,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 9793892 },
        },
        {
          label: '신혼부부 특별공급 추첨공급 맞벌이',
          percent: 200,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 15067526 },
        },
      ],
    },
    tracks: [
      {
        requiresAny: [],
        incomeLabels: [
          '생애최초 특별공급 우선공급',
          '생애최초 특별공급 우선공급 맞벌이',
          '생애최초 특별공급 일반공급',
          '생애최초 특별공급 일반공급 맞벌이',
          '생애최초 특별공급 추첨공급',
          '생애최초 특별공급 추첨공급 맞벌이',
        ],
      },
      {
        requiresAny: ['신혼부부', '예비신혼부부', '6세 이하 자녀', '한부모가족'],
        incomeLabels: [
          '신혼부부 특별공급 우선공급',
          '신혼부부 특별공급 우선공급 맞벌이',
          '신혼부부 특별공급 일반공급',
          '신혼부부 특별공급 일반공급 맞벌이',
          '신혼부부 특별공급 추첨공급',
          '신혼부부 특별공급 추첨공급 맞벌이',
        ],
      },
    ],
  },
  'sale-2026000652': {
    facts: {
      tenure: '분양',
      targetGroups: ['일반', '신혼부부', '신생아가구', '다자녀', '기타'],
      income: [
        {
          label: '신혼부부 특별공급 우선공급',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7533763, 3: 7533763 },
        },
        {
          label: '신혼부부 특별공급 우선공급 맞벌이',
          percent: 120,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 9040516, 3: 9040516 },
        },
        {
          label: '신혼부부 특별공급 일반공급',
          percent: 140,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 10547268, 3: 10547268 },
        },
        {
          label: '신혼부부 특별공급 일반공급 맞벌이',
          percent: 160,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 12054021, 3: 12054021 },
        },
        {
          label: '기준 없음(신혼부부 특별공급 추첨공급)',
          percent: null,
          basis: null,
          monthlyLimitKrwByHouseholdSize: null,
        },
        {
          label: '생애최초 특별공급 우선공급',
          percent: 130,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 9793892, 3: 9793892 },
        },
        {
          label: '생애최초 특별공급 일반공급',
          percent: 160,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 12054021, 3: 12054021 },
        },
        {
          label: '기준 없음(생애최초 특별공급 추첨공급)',
          percent: null,
          basis: null,
          monthlyLimitKrwByHouseholdSize: null,
        },
      ],
    },
    tracks: [
      {
        requiresAny: ['신혼부부'],
        incomeLabels: [
          '신혼부부 특별공급 우선공급',
          '신혼부부 특별공급 우선공급 맞벌이',
          '신혼부부 특별공급 일반공급',
          '신혼부부 특별공급 일반공급 맞벌이',
          '기준 없음(신혼부부 특별공급 추첨공급)',
        ],
      },
      {
        requiresAny: [],
        incomeLabels: [
          '생애최초 특별공급 우선공급',
          '생애최초 특별공급 일반공급',
          '기준 없음(생애최초 특별공급 추첨공급)',
        ],
      },
    ],
  },
  'soco-6953': {
    facts: {
      tenure: '월세',
      targetGroups: ['청년', '신혼부부', '예비신혼부부'],
      income: [
        {
          label: '청년 특별공급 1순위 100% 이하',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 5866270, 3: 8168429 },
        },
        {
          label: '청년 특별공급 2순위 110% 이하',
          percent: 110,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 6452897, 3: 8985272 },
        },
        {
          label: '청년 특별공급 3순위 120% 이하',
          percent: 120,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7039524, 3: 9802115 },
        },
        {
          label: '기준 없음(일반공급)',
          percent: null,
          basis: null,
          monthlyLimitKrwByHouseholdSize: null,
        },
      ],
    },
    tracks: [
      {
        requiresAny: [],
        incomeLabels: [
          '청년 특별공급 1순위 100% 이하',
          '청년 특별공급 2순위 110% 이하',
          '청년 특별공급 3순위 120% 이하',
        ],
      },
      { requiresAny: [], incomeLabels: ['기준 없음(일반공급)'] },
      { requiresAny: ['신혼부부', '예비신혼부부'], incomeLabels: ['기준 없음(일반공급)'] },
    ],
  },
  'rent-21692': {
    facts: {
      tenure: '월세',
      targetGroups: ['신혼부부', '예비신혼부부', '한부모가족'],
      income: [
        {
          label: '신혼부부·한부모가족 100% 이하',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 8168429 },
        },
        {
          label: '신혼부부·한부모가족 110% 이하',
          percent: 110,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 6452897, 3: 8985272 },
        },
        {
          label: '신혼부부·한부모가족 120% 이하',
          percent: 120,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7039524, 3: 9802115 },
        },
        {
          label: '신혼부부·한부모가족 130% 이하',
          percent: 130,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7626151, 3: 10618958 },
        },
        {
          label: '신혼부부·한부모가족 140% 이하',
          percent: 140,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 8212778, 3: 11435801 },
        },
      ],
    },
    tracks: [
      {
        requiresAny: ['신혼부부', '예비신혼부부', '한부모가족'],
        incomeLabels: [
          '신혼부부·한부모가족 100% 이하',
          '신혼부부·한부모가족 110% 이하',
          '신혼부부·한부모가족 120% 이하',
          '신혼부부·한부모가족 130% 이하',
          '신혼부부·한부모가족 140% 이하',
        ],
      },
      {
        requiresAny: ['신혼부부', '예비신혼부부', '한부모가족'],
        incomeLabels: [
          '신혼부부·한부모가족 100% 이하',
          '신혼부부·한부모가족 110% 이하',
          '신혼부부·한부모가족 120% 이하',
          '신혼부부·한부모가족 130% 이하',
          '신혼부부·한부모가족 140% 이하',
        ],
      },
    ],
  },
  'soco-6952': {
    facts: {
      tenure: '월세',
      targetGroups: ['청년'],
      income: [
        {
          label: '청년 특별공급 1순위 100% 이하',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 5866270, 3: 8168429 },
        },
        {
          label: '청년 특별공급 2순위 110% 이하',
          percent: 110,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 6452897, 3: 8985272 },
        },
        {
          label: '청년 특별공급 3순위 120% 이하',
          percent: 120,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7039524, 3: 9802115 },
        },
        {
          label: '기준 없음(일반공급)',
          percent: null,
          basis: null,
          monthlyLimitKrwByHouseholdSize: null,
        },
      ],
    },
    tracks: [
      {
        requiresAny: [],
        incomeLabels: [
          '청년 특별공급 1순위 100% 이하',
          '청년 특별공급 2순위 110% 이하',
          '청년 특별공급 3순위 120% 이하',
        ],
      },
      { requiresAny: [], incomeLabels: ['기준 없음(일반공급)'] },
    ],
  },
  'sale-1535': {
    facts: {
      tenure: '분양',
      targetGroups: [
        '일반',
        '신혼부부',
        '예비신혼부부',
        '신생아가구',
        '다자녀',
        '한부모가족',
        '기타',
      ],
      income: [
        {
          label: '다자녀가구·노부모부양 특별공급 우선공급',
          percent: 120,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 9040516, 3: 9040516 },
        },
        {
          label: '다자녀가구·노부모부양 특별공급 우선공급 맞벌이',
          percent: 130,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 9793892, 3: 9793892 },
        },
        {
          label: '다자녀가구·노부모부양 특별공급 추첨공급 맞벌이',
          percent: 200,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 15067526, 3: 15067526 },
        },
        {
          label: '생애최초·신혼부부·신생아 특별공급 우선공급',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7533763, 3: 7533763 },
        },
        {
          label: '생애최초·신혼부부·신생아 특별공급 우선공급 맞벌이',
          percent: 120,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 9040516, 3: 9040516 },
        },
        {
          label: '생애최초·신혼부부 특별공급 일반공급',
          percent: 130,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 9793892, 3: 9793892 },
        },
        {
          label: '생애최초·신혼부부 특별공급 일반공급 맞벌이',
          percent: 140,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 10547268, 3: 10547268 },
        },
        {
          label: '생애최초·신혼부부 특별공급 추첨공급 맞벌이',
          percent: 200,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 15067526, 3: 15067526 },
        },
        {
          label: '신혼부부·신생아 특별공급 배점 가구소득',
          percent: 80,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 6027010, 3: 6027010 },
        },
        {
          label: '신혼부부·신생아 특별공급 배점 가구소득 맞벌이',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7533763, 3: 7533763 },
        },
        {
          label: '신생아 특별공급 일반공급',
          percent: 140,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 10547268, 3: 10547268 },
        },
        {
          label: '신생아 특별공급 일반공급 맞벌이',
          percent: 150,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 11300645, 3: 11300645 },
        },
        {
          label: '신생아 특별공급 추첨공급 맞벌이',
          percent: 200,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 15067526, 3: 15067526 },
        },
        {
          label: '일반공급 전용면적 60㎡ 이하 신생아 우선공급·우선공급(1순위자)·추첨공급',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7533763, 3: 7533763 },
        },
        {
          label: '일반공급 전용면적 60㎡ 이하 신생아 우선공급·우선공급(1순위자) 맞벌이',
          percent: 140,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 10547268, 3: 10547268 },
        },
        {
          label: '일반공급 전용면적 60㎡ 이하 추첨공급 맞벌이',
          percent: 200,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 15067526, 3: 15067526 },
        },
        {
          label:
            '기준 없음(일반공급 전용면적 60㎡ 초과, 기관추천·국가유공자·지역균형발전 특별공급)',
          percent: null,
          basis: null,
          monthlyLimitKrwByHouseholdSize: null,
        },
      ],
    },
    tracks: [],
  },
  'sale-1536': {
    facts: {
      tenure: '분양',
      targetGroups: [
        '일반',
        '신혼부부',
        '예비신혼부부',
        '신생아가구',
        '한부모가족',
        '다자녀',
        '장애인',
        '기타',
      ],
      income: [
        {
          label: '신혼부부·신생아 배점 80% 이하(맞벌이 100%)',
          percent: 80,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 6027010, 3: 6027010 },
        },
        {
          label: '일반공급 60㎡ 이하·생애최초 우선·신혼 우선·신생아 우선 100% 이하',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7533763, 3: 7533763 },
        },
        {
          label: '다자녀·노부모 우선 120% 이하',
          percent: 120,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 9040516, 3: 9040516 },
        },
        {
          label: '생애최초·신혼 일반·추첨 130% 이하',
          percent: 130,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 9793892, 3: 9793892 },
        },
        {
          label: '신생아 일반·추첨 및 맞벌이 구간 140% 이하',
          percent: 140,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 10547268, 3: 10547268 },
        },
        {
          label: '신생아 일반 맞벌이 150% 이하',
          percent: 150,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 11300645, 3: 11300645 },
        },
        {
          label: '추첨공급 맞벌이 200% 이하',
          percent: 200,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 15067526, 3: 15067526 },
        },
        {
          label: '기준 없음(일반공급 60㎡ 초과·기관추천·협의양도인·지역균형발전)',
          percent: null,
          basis: null,
          monthlyLimitKrwByHouseholdSize: null,
        },
      ],
    },
    tracks: [],
  },
  'rent-21628': {
    facts: {
      tenure: '월세',
      targetGroups: ['청년', '신혼부부', '예비신혼부부', '한부모가족', '수급자·차상위', '기타'],
      income: [
        {
          label: '대학생·청년·신혼부부·한부모가족 100% 이하',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 3: 8168429 },
        },
        {
          label: '대학생·청년·신혼부부·한부모가족 110% 이하',
          percent: 110,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 6452897, 3: 8985272 },
        },
        {
          label: '대학생·청년·맞벌이 신혼부부 120% 이하',
          percent: 120,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7039524, 3: 9802115 },
        },
        {
          label: '맞벌이 신혼부부·예비신혼부부 가산 130% 이하',
          percent: 130,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 7626151, 3: 10618958 },
        },
        {
          label: '예비신혼부부 맞벌이 가산 140% 이하',
          percent: 140,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 8212778, 3: 11435801 },
        },
      ],
    },
    tracks: [],
  },
};
