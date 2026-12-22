'use client';

import { useEffect, useState } from 'react';

import { depositRange } from '@/entities/housing-notices/lib/convertRent';

import { compareRent } from '../lib/compareRent';
import { depositSteps } from '../lib/depositSteps';
import { findRentUnit } from '../lib/findRentUnit';
import { parseManwon, parseRate } from '../lib/parseLoanInput';
import { manualTerms } from '../lib/toRentConversion';
import type { RentCalculation } from './rentConversion';
import { RENT_CONVERSION_SECTION, RentConversionKind } from './rentConversion';
import type { RentUnitRequest } from './rentUnitRequest';
import { RENT_UNIT_REQUEST_EVENT } from './rentUnitRequest';

/** 입력한 현금과 금리는 이 화면에만 있고 서버로 보내거나 저장하지 않는다. */
export function useRentConversion({ kind, terms: noticeTerms, places }: RentCalculation) {
  const [placeName, setPlaceName] = useState(places[0].name);
  const [unitKey, setUnitKey] = useState('');
  const [step, setStep] = useState(0);
  const [manualRateText, setManualRateText] = useState('');
  const [loanOn, setLoanOn] = useState(false);
  const [cashText, setCashText] = useState('');
  const [loanRateText, setLoanRateText] = useState('');

  /** 집 찾기에서 고른 집을 골라 두고 이 카드로 옮겨 온다. */
  useEffect(() => {
    const open = (event: Event) => {
      const found = findRentUnit(places, (event as CustomEvent<RentUnitRequest>).detail);
      if (found) {
        setPlaceName(found.placeName);
        setUnitKey(found.unitKey);
        setStep(0);
      }
      showCard();
    };
    window.addEventListener(RENT_UNIT_REQUEST_EVENT, open);
    return () => window.removeEventListener(RENT_UNIT_REQUEST_EVENT, open);
  }, [places]);

  const place = places.find(({ name }) => name === placeName) ?? places[0];
  const unit = place.units.find(({ key }) => key === unitKey) ?? place.units[0];

  const manualRate = parseRate(manualRateText);
  const enteredTerms = manualRate ? manualTerms(manualRate) : null;
  const terms = kind === RentConversionKind.MANUAL ? enteredTerms : noticeTerms;

  const cashKrw = parseManwon(cashText);
  const ratePercent = parseRate(loanRateText);
  const loan = loanOn && cashKrw !== null && ratePercent !== null ? { cashKrw, ratePercent } : null;

  const range = terms && depositRange(unit, terms);
  const steps = range && depositSteps(unit.depositKrw, range);
  const depositKrw = steps ? steps.depositAt(step) : unit.depositKrw;

  return {
    place,
    unit,
    terms,
    range,
    steps,
    step,
    depositKrw,
    loan,
    comparison: terms && compareRent(unit, terms, depositKrw, loan),
    manualRateText,
    manualRateInvalid: manualRateText.trim() !== '' && !manualRate,
    loanOn,
    cashText,
    cashInvalid: cashText.trim() !== '' && cashKrw === null,
    loanRateText,
    loanRateInvalid: loanRateText.trim() !== '' && ratePercent === null,
    setStep,
    setLoanOn,
    setCashText,
    setLoanRateText,
    selectPlace: (name: string) => {
      setPlaceName(name);
      setUnitKey('');
      setStep(0);
    },
    selectUnit: (key: string) => {
      setUnitKey(key);
      setStep(0);
    },
    changeManualRate: (text: string) => {
      setManualRateText(text);
      setStep(0);
    },
  };
}

/** 키보드와 화면 읽기 프로그램도 따라오도록 제목으로 포커스를 옮긴다. */
function showCard() {
  const { id } = RENT_CONVERSION_SECTION;
  document.getElementById(id)?.scrollIntoView();
  const heading = document.getElementById(`${id}-heading`);
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}
