/** 한국어 문장에 혼자 나와도 `HousingDetail`의 이름으로 볼 수 있는 것과, 정하지 못한 값 */
const terms = new Set(
  `null NULL Null true false
  slug documentHash startedAt finishedAt summary sections facts locations unresolved brief
  units costs eligibility incomeAssets pitfalls schedule howToApply documents moveIn
  residencePeriod notes blocks headers rows
  tenure regions sido sigungu targetGroups opensAt closesAt recruitUnits homelessRequired
  subscriptionAccount minPayments income basis monthlyLimitKrwByHouseholdSize assets
  totalAssetsKrw carKrw ageRange maxYears includesEngaged unmarriedRequired residency
  depositMinKrw depositMaxKrw monthlyRentMinKrw monthlyRentMaxKrw salePriceMinKrw salePriceMaxKrw
  exclusiveAreaM2 conversion ratePercent maxRentShare minAddedKrw maxDepositShare stepKrw
  supplyType houseType count depositKrw minDepositKrw maxDepositKrw monthlyRentKrw salePriceKrw
  selfChecks contractDepositPercent priceTiers supplyTracks paymentPlans depositOptions
  homeSelection incomeOverKrwByHouseholdSize incomeUpToKrwByHouseholdSize requiresAny
  maxMarriageYears incomeLabels assetLabels amountKrw maxKrw raisesIncomeForBirths findOwn assignedLater`.split(
    /\s+/,
  ),
);

/** 단지 이름이나 보통 문장에도 나오는 이름. `facts.costs`처럼 점으로 이었을 때만 잡는다. */
const commonWords = new Set(
  `id type text list table steps items item title source page sheet label when how caption
  name address note value min max percent required allowed increase decrease methods application
  marriage overview selection contact lead points questions question answer support example times
  months payments subscription contract construction monthly later listed`.split(/\s+/),
);

/** 웹 주소, 이메일, 파일 이름. 안에 든 글자는 문장이 아니다. */
const addresses = [
  /(?:https?:\/\/|www\.)\S*/gi,
  /[\w.+-]+@[\w.-]+/g,
  /(?:[\w-]+\.)+(?:kr|com|net|org|me|gle|app|io|sh|co)(?![A-Za-z])(?:[/?#:]\S*)?/gi,
  /[\w.-]+\.(?:pdf|hwpx?|docx?|xlsx?|pptx?|zip|jpe?g|png|gif|tiff?)(?![A-Za-z])/gi,
];

/** `facts.ageRange`, `locations[0].units[]`까지 한 덩어리로 찾는다. 앞뒤가 영문자·숫자면 다른 낱말이다. */
const words =
  /(?<![\w-])[A-Za-z][A-Za-z0-9]*(?:\[\d*\])?(?:\.[A-Za-z][A-Za-z0-9]*(?:\[\d*\])?)*(?![\w-])/g;

/** 문장에 섞인 규격의 필드 이름과 null·true·false. 없으면 [] */
export function internalTerms(text: string): string[] {
  const sentence = addresses.reduce((rest, address) => rest.replace(address, ' '), text);
  const found = (sentence.match(words) ?? []).filter((word) => {
    const names = word.replace(/\[\d*\]/g, '').split('.');
    return (
      names.some((name) => terms.has(name)) ||
      (names.length > 1 && names.every((name) => commonWords.has(name)))
    );
  });
  return [...new Set(found)];
}

/** 내부 용어가 섞인 문장을 뺀다 */
export function withoutInternalTerms(texts: string[]): string[] {
  return texts.filter((text) => !internalTerms(text).length);
}
