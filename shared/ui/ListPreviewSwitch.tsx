'use client';

import { useSearchParams } from 'next/navigation';
import type { CSSProperties, ReactNode } from 'react';

import { STORED_VALUE } from '../lib/storedValue';

type Props = {
  /** 하나라도 주소에 있으면 미리 만든 목록과 실제 목록이 다르다. */
  filterKeys?: readonly string[];
  /** 브라우저 저장소에 이 값이 적혀 있어도 미리 만든 목록을 쓰지 않는다. 적힌 값은 children에서 `STORED_VALUE`로 쓴다. */
  storageKey?: string;
  /** 필터하지 않은 목록의 앞부분 */
  preview: ReactNode;
  /** 미리 만든 목록을 쓰지 않을 때 보여줄 스켈레톤 */
  children: ReactNode;
};

/**
 * 미리 만든 화면은 주소의 필터나 방문자를 모르므로, 실제 목록과 다를 때는 그리기 전에 스켈레톤으로 바꾼다.
 * 서버에서 `useSearchParams`를 읽으면 첫 HTML에서 목록이 빠지므로 브라우저에서만 읽는다.
 */
export default function ListPreviewSwitch(props: Props) {
  return typeof window === 'undefined' ? <FirstHtml {...props} /> : <InBrowser {...props} />;
}

/** 새로 연 화면. 인라인 스크립트가 HTML을 읽는 도중에 바로 실행된다. */
function FirstHtml({ filterKeys = [], storageKey = '', preview, children }: Props) {
  const script = `(function(s,keys,stored){
var p=new URLSearchParams(location.search),differs=keys.some(function(k){return p.get(k)}),v;
try{v=stored&&localStorage.getItem(stored)}catch(e){}
if(v){differs=true;s.style.setProperty('${STORED_VALUE}',v)}
if(differs){s.hidden=false;s.previousElementSibling.hidden=true}
})(document.currentScript.previousElementSibling,${JSON.stringify(filterKeys)},${JSON.stringify(storageKey)})`;
  return (
    <>
      <div className="contents">{preview}</div>
      <div hidden className="contents">
        {children}
      </div>
      <script dangerouslySetInnerHTML={{ __html: script }} />
    </>
  );
}

/** 사이트 안에서 이동한 화면 */
function InBrowser({ filterKeys = [], storageKey = '', preview, children }: Props) {
  const params = useSearchParams();
  const stored = readStored(storageKey);
  if (!stored) return filterKeys.some((key) => params.get(key)) ? children : preview;
  return (
    <div className="contents" style={{ [STORED_VALUE]: stored } as CSSProperties}>
      {children}
    </div>
  );
}

function readStored(key: string) {
  try {
    return key && localStorage.getItem(key);
  } catch {
    return null;
  }
}
