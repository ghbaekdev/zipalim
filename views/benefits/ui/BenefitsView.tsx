import type { ReactNode } from 'react';

import BenefitTabs, { BenefitTab } from '@/widgets/benefit-navigation/ui/BenefitTabs';

import PageHeading from '@/shared/ui/PageHeading';

type Props = { children: ReactNode };

export default function BenefitsView({ children }: Props) {
  return (
    <main className="hub-page">
      <div className="hub-container hub-page-content">
        <PageHeading title="지원 혜택">
          <BenefitTabs current={BenefitTab.ALL} />
        </PageHeading>
        {children}
      </div>
    </main>
  );
}
