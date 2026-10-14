import CampanhasClient from './campanhas-client';

export const generateMetadata = async () => {
  return {
    title: 'Campaigns Management',
    description: 'Create and manage marketing campaigns',
    openGraph: {
      title: 'Campaigns Management',
      description: 'Create and manage marketing campaigns',
      images: [{ url: '/default-campaign.jpg' }],
      locale: 'pt_BR',
      type: 'website',
    },
    twitter: {
      card: 'summary',
      title: 'Campaigns Management',
      description: 'Create and manage marketing campaigns',
      images: ['/default-campaign.jpg'],
    },
  };
};

export default function CampanhasPage() {
  return <CampanhasClient />;
}