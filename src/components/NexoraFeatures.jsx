import React from 'react';
import MagicBento from './MagicBento';

const nexoraItems = [
  {
    label: 'CLIENTS',
    title: 'Client Management',
    description: 'Manage client profiles and information in one place.',
    visual: 'collaboration'
  },
  {
    label: 'SERVICES',
    title: 'Service Management',
    description: 'Organize and manage all client services.',
    visual: 'dashboard'
  },
  {
    label: 'PROJECTS',
    title: 'Project Tracking',
    description: 'Monitor project progress and completion.',
    visual: 'analytics'
  },
  {
    label: 'RENEWALS',
    title: 'Renewal Reminders',
    description: 'Track renewal dates and never miss an expiry.',
    visual: 'automation'
  },
  {
    label: 'PAYMENTS',
    title: 'Payment Management',
    description: 'Track payments, pending amounts and transactions.',
    visual: 'analytics'
  },
  {
    label: 'SECURITY',
    title: 'Secure Administration',
    description: 'Keep administrative operations organized and protected.',
    visual: 'security'
  }
];

export default function NexoraFeatures() {
  return (
    <section className="nexora-features">
      <div className="nexora-features__heading">
        <span>WHAT NEXORA OFFERS</span>
        <h2>Everything you need to manage your services</h2>
        <p>
          One platform to manage clients, services,
          projects, payments and renewals.
        </p>
      </div>

      <MagicBento
        items={nexoraItems}
        columns={3}
        rowHeight={210}
        gap={16}
        radius={20}
        theme="dark"
        glowColor="#38BDF8"
        enableBorderGlow={true}
        enableSpotlight={true}
        spotlightRadius={250}
        enableStars={false}
        enableTilt={false}
        enableMagnetism={false}
        clickEffect={true}
        textAutoHide={true}
        intro={true}
        disableAnimations={false}
      />
    </section>
  );
}
