'use client';

import { useState } from 'react';

import { depositRange } from '@/entities/housing-notices/lib/convertRent';

import { compareRent } from '../lib/compareRent';
import { depositSteps } from '../lib/depositSteps';
import { parseManwon, parseRate } from '../lib/parseLoanInput';
import { manualTerms } from '../lib/toRentConversion';
import type { RentCalculation } from './rentConversion';
import { RentConversionKind } from './rentConversion';

/** 입력한 현금과 금리는 이 화면에만 있고 서버로 보내거나 저장하지 않는다. */
export function useRentConversion({ kind, terms: noticeTerms, places }: RentCalculation) {
  const [placeName, setPlaceName] = useState(places[0].name);
  const [unitKey, setUnitKey] = useState('');
  const [step, setStep] = useState(0);
  const [manualRateText, setManualRateText] = useState('');
  const [loanOn, setLoanOn] = useState(false);
  const [cashText, setCashText] = useState('');
  const [loanRateText, setLoanRateText] = useState('');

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
