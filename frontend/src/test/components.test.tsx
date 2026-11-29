import '@testing-library/jest-dom/vitest';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { IntegrityScoreBadge, RiskBadge, StatusBadge } from '../components/StatusBadge';
import { RiskScoreCard } from '../components/RiskScoreCard';
import { QRDisplay } from '../components/QRDisplay';
import { StatCard } from '../components/StatCard';

describe('OFFERTRUST UI Components', () => {
  it('renders RiskBadge, StatusBadge, and IntegrityScoreBadge accurately', () => {
    render(
      <div>
        <RiskBadge level="Critical" />
        <StatusBadge status="Verified" />
        <IntegrityScoreBadge score={95} />
      </div>
    );
    expect(screen.getByText('Critical Risk')).toBeInTheDocument();
    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.getByText('95/100')).toBeInTheDocument();
  });

  it('renders RiskScoreCard with explainable risk indicators and HR advisory', () => {
    render(
      <RiskScoreCard
        score={22}
        riskLevel="Critical"
        offerUid="OT-2026-7730"
        companyName="Apex Cybernetics Corp"
        explanations={[
          { category: 'Scam Phrase', severity: 'Critical', message: 'Requests upfront laptop deposit.' },
        ]}
      />
    );
    expect(screen.getByText('22')).toBeInTheDocument();
    expect(screen.getAllByText('Critical Risk')).toHaveLength(2);
    expect(screen.getByText(/Requests upfront laptop deposit/i)).toBeInTheDocument();
    expect(screen.getByText(/does not replace official HR confirmation/i)).toBeInTheDocument();
  });

  it('renders QRDisplay with zero PII notice and verification link', () => {
    render(
      <MemoryRouter>
        <QRDisplay offerUid="OT-2026-8841" qrToken="tok-abc" />
      </MemoryRouter>
    );
    expect(screen.getByText(/Zero confidential candidate PII exposed/i)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /Open Public Verification View/i });
    expect(link).toHaveAttribute('href', '/qr-verify/tok-abc');
  });

  it('renders StatCard KPI values', () => {
    render(<StatCard title="Verified Offers" value={42} subtitle="Official HR confirmed" icon={<span>icon</span>} />);
    expect(screen.getByText('Verified Offers')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
  });
});
