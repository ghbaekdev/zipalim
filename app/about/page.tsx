import ServiceIntroView from '@/views/service-guides/ui/ServiceIntroView';

import { pageMetadata } from '../_lib/seo';

export const metadata = pageMetadata(
  '/about',
  '서비스 소개',
  '내집알림은 전국 공공임대와 분양 공고를 모으고, 우리 집 조건과 비교해 보여주는 서비스예요.',
);

export default function Page() {
  return <ServiceIntroView />;
}
