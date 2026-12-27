const lhNotice = (id: string, type: string) =>
  `https://apply.lh.or.kr/lhapply/apply/wt/wrtanc/selectWrtancInfo.do?panId=${id}&${type}`;
const shNotice = (id: string) =>
  `https://www.i-sh.co.kr/main/lay2/program/S1T294C295/www/brd/m_241/view.do?seq=${id}`;
const youthNotice = (id: string) =>
  `https://soco.seoul.go.kr/youth/bbs/BMSR00015/view.do?boardId=${id}&menuNo=400008`;

/** 여러 글이 함께 쓰는 공식 자료의 주소. 쪽 번호는 글마다 적는다. */
export const sourceUrl = {
  MYHOME_HAPPY: 'https://www.myhome.go.kr/hws/portal/cont/selectHappyHouseView.do',
  /** 서울시가 증빙자료와 함께 옮겨 둔 「주택공급에 관한 규칙」 제53조 */
  RULE_53: 'https://news.seoul.go.kr/welfare/archives/563722',
  LH_GONGNEUNG: lhNotice('2015122300021142', 'ccrCnntSysDsCd=03&uppAisTpCd=06&aisTpCd=10&mi=1026'),
  LH_GWACHEON: lhNotice('2015122300021178', 'ccrCnntSysDsCd=03&uppAisTpCd=39&aisTpCd=42&mi=1026'),
  LH_CHUNGBUK_1: lhNotice('2015122300021202', 'ccrCnntSysDsCd=03&uppAisTpCd=13&aisTpCd=26&mi=1026'),
  LH_CHUNGBUK_2: lhNotice('2015122300021204', 'ccrCnntSysDsCd=03&uppAisTpCd=13&aisTpCd=26&mi=1026'),
  LH_JECHEON: lhNotice('2015122300021176', 'ccrCnntSysDsCd=03&uppAisTpCd=06&aisTpCd=48&mi=1026'),
  LH_CHUNGBUK_YOUTH: lhNotice(
    '2015122300021212',
    'ccrCnntSysDsCd=03&uppAisTpCd=13&aisTpCd=26&mi=1026',
  ),
  LH_HANAM: lhNotice('2015122300021201', 'ccrCnntSysDsCd=03&uppAisTpCd=06&aisTpCd=07&mi=1026'),
  LH_CHUNGJU:
    'https://apply.lh.or.kr/lhapply/apply/wt/wrtanc/selectWrtancInfo.do?panId=2015122300021233&ccrCnntSysDsCd=03&uppAisTpCd=06&aisTpCd=07&mi=1026',
  LH_GOESAN: lhNotice('2015122300021209', 'ccrCnntSysDsCd=03&uppAisTpCd=06&aisTpCd=09&mi=1026'),
  LH_BUSAN_DORM: lhNotice('2015122300021235', 'ccrCnntSysDsCd=03&uppAisTpCd=13&aisTpCd=26&mi=1026'),
  LH_DANGSU: lhNotice('0000061239', 'ccrCnntSysDsCd=02&uppAisTpCd=05&aisTpCd=05&mi=1027'),
  SH_JEONSE: shNotice('315160'),
  SH_JEONSE_52: shNotice('315155'),
  SH_GODEOK: shNotice('312005'),
  SH_HAPPY: shNotice('315316'),
  SH_ANSIM: shNotice('313843'),
  SH_MIRINAE: shNotice('315491'),
  SEODAEMUN:
    'https://www.applyhome.co.kr/ai/aia/selectAPTLttotPblancDetail.do?houseManageNo=2026000652&pblancNo=2026000652',
  CHEONAN:
    'https://www.applyhome.co.kr/ai/aia/selectAPTLttotPblancDetail.do?houseManageNo=2026000534&pblancNo=2026000534',
  DAEJEON:
    'https://www.applyhome.co.kr/ai/aia/selectAPTLttotPblancDetail.do?houseManageNo=2026000623&pblancNo=2026000623',
  SOCO_HWARANGDAE: youthNotice('6953'),
  SOCO_GYODAE: youthNotice('6930'),
  SOCO_YEONSINNAE: youthNotice('6942'),
  SOCO_PUBLIC: youthNotice('6624'),
  GH_GURI:
    'https://apply.gh.or.kr/sb/sr/sr7150/selectPbancDetailView.do?pbancKndCd=01&pbancNo=930&previewYn=N',
  GH_GWANGGYO:
    'https://www.gh.or.kr/gh/announcement-of-salerental001.do?mode=view&articleNo=65302&srCategoryId=12',
} as const;
