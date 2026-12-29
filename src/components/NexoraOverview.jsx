import React from 'react';
import ContextMeter from './ContextMeter';

const NexoraOverview = () => {
  return (
    <ContextMeter
      title="Nexora Business Overview"
      limit={100}
      segments={48}
      defaultOpen={true}
      showRemaining={true}
      surfaceColor="#18181b"
      color="#38BDF8"
      duration={360}
      width={320}
      radius={22}
      items={[
        { label: 'Active Services', tokens: 35 },
        { label: 'Active Projects', tokens: 25 },
        { label: 'Registered Clients', tokens: 20 },
        { label: 'Upcoming Renewals', tokens: 20 }
      ]}
    />
  );
};

export default NexoraOverview;
