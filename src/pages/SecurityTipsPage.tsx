import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  Key,
  Smartphone,
  Wifi,
  AlertOctagon,
  PhoneCall,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Lock,
  Eye,
  Info
} from 'lucide-react';
import { Card, Button } from '@/components/ui';

interface TipCard {
  id: string;
  category: string;
  icon: any;
  title: string;
  summary: string;
  doList: string[];
  dontList: string[];
}

const TIPS: TipCard[] = [
  {
    id: 'phishing',
    category: 'Scams & Messages',
    icon: AlertOctagon,
    title: 'How to Spot a Fake Message or Email',
    summary: 'Scammers frequently pretend to be trusted organizations (like IT support, your bank, or parcel delivery) to create fake urgency.',
    doList: [
      'Check the sender address carefully — scammers use subtle misspellings (e.g. @univ-verify.com instead of @university.edu).',
      'Look for artificial urgency (e.g. "Your account will be deleted in 2 hours").',
      'When in doubt, open the official app or website directly instead of clicking links in the message.'
    ],
    dontList: [
      'Never share your one-time passwords (OTP) or authentication codes with anyone.',
      'Do not download attachments you were not expecting.',
      'Never respond to urgent requests demanding gift cards or cryptocurrency.'
    ]
  },
  {
    id: 'passwords',
    category: 'Account Safety',
    icon: Key,
    title: 'Creating Passwords That Are Easy to Remember but Hard to Crack',
    summary: 'Long passphrases made of multiple unrelated words are much more secure than short passwords with complicated symbols.',
    doList: [
      'Use passphrases made of 4 or more random words (e.g. "CoffeeMonkeySunsetPencil").',
      'Use a password manager (like Apple Keychain, Bitwarden, or 1Password) to store your passwords safely.',
      'Change your password immediately if an app notifies you of a data breach.'
    ],
    dontList: [
      'Never reuse the exact same password for your primary email and your banking accounts.',
      'Avoid using obvious details like your birth year, pet names, or "Password123".',
      'Never write down your passwords on sticky notes attached to your computer.'
    ]
  },
  {
    id: 'mfa',
    category: 'Protection',
    icon: Smartphone,
    title: 'Turn on Two-Factor Authentication (2FA)',
    summary: 'Two-factor authentication protects you even if someone manages to guess or steal your password.',
    doList: [
      'Enable 2-Step Verification on your university portal, email, and social media accounts.',
      'Use an authenticator app (like Google Authenticator or Microsoft Authenticator) when available.',
      'Keep your backup recovery codes stored in a secure location.'
    ],
    dontList: [
      'Never approve a 2FA notification prompt on your phone if you didn’t just try to log in.',
      'Do not read authentication codes aloud to callers claiming to be customer service.'
    ]
  },
  {
    id: 'wifi',
    category: 'Browsing & Devices',
    icon: Wifi,
    title: 'Staying Safe on Public Wi-Fi Networks',
    summary: 'Public Wi-Fi at airports, cafes, and libraries can be unencrypted and monitored by strangers.',
    doList: [
      'Use your phone’s mobile hotspot instead of untrusted free Wi-Fi for sensitive work.',
      'Make sure websites display the padlock icon (https://) before entering any information.',
      'Keep your phone and laptop operating systems updated to get the latest security patches.'
    ],
    dontList: [
      'Avoid online banking or shopping while connected to an open, password-free Wi-Fi network.',
      'Do not leave your laptop or phone unattended in public study areas.'
    ]
  },
  {
    id: 'emergency',
    category: 'First Aid',
    icon: Shield,
    title: 'What to Do If You Think You Were Scammed',
    summary: 'Quick action can prevent further damage. Here are the immediate steps you should take right now.',
    doList: [
      'Disconnect your device from Wi-Fi immediately if you downloaded a strange file.',
      'Change your password from another safe device right away.',
      'If money was transferred, contact your bank’s fraud department immediately.',
      'Report the incident here on CyberShield so our campus security team can assist you.'
    ],
    dontList: [
      'Do not panic or delete the evidence — screenshots of the scam help the security team track it down.',
      'Do not communicate further with the scammer.'
    ]
  }
];

export default function SecurityTipsPage() {
  const navigate = useNavigate();
  const [selectedTip, setSelectedTip] = useState<string>(TIPS[0].id);

  const active = TIPS.find((t) => t.id === selectedTip) || TIPS[0];
  const IconComponent = active.icon;

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Everyday Security Tips & Guidance
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Simple, practical rules to keep your university accounts, personal data, and devices secure.
          </p>
        </div>
        <Button size="sm" onClick={() => navigate('/copilot')}>
          Ask Security Assistant
        </Button>
      </div>

      {/* Main 2-column layout */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 1fr) minmax(0, 2fr)', gap: '1.5rem', alignItems: 'start' }}>
        {/* Left Side: Category Navigator */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {TIPS.map((tip) => {
            const isSel = tip.id === selectedTip;
            const Icon = tip.icon;
            return (
              <button
                key={tip.id}
                type="button"
                onClick={() => setSelectedTip(tip.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.875rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: isSel ? '1px solid var(--border-focus)' : '1px solid var(--border-default)',
                  background: isSel ? 'var(--bg-surface)' : 'var(--bg-card)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: 'var(--radius-sm)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isSel ? 'var(--color-primary)' : 'var(--bg-base)',
                  color: isSel ? '#FFFFFF' : 'var(--text-secondary)',
                  flexShrink: 0,
                }}>
                  <Icon size={16} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontSize: '0.6875rem', textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>
                    {tip.category}
                  </span>
                  <span style={{ fontSize: '0.875rem', fontWeight: isSel ? 600 : 500, color: 'var(--text-primary)', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {tip.title}
                  </span>
                </div>
              </button>
            );
          })}

          {/* Quick Help Box */}
          <div className="card" style={{ marginTop: '1rem', background: 'var(--bg-base)', border: '1px solid var(--border-default)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
              <PhoneCall size={16} />
              <strong style={{ fontSize: '0.8125rem' }}>Need Immediate Help?</strong>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.4, marginBottom: '0.75rem' }}>
              In India, call the national Cyber Fraud Helpline at <strong>1930</strong> or file a complaint on <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer" style={{ color: 'var(--color-primary)' }}>cybercrime.gov.in</a>.
            </p>
            <Button size="sm" variant="secondary" onClick={() => navigate('/incidents/report')} style={{ width: '100%' }}>
              Report a Problem Now
            </Button>
          </div>
        </div>

        {/* Right Side: Detailed Tip Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 'var(--radius-md)',
              background: 'rgba(59, 130, 246, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-primary)',
            }}>
              <IconComponent size={22} />
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                {active.category}
              </span>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {active.title}
              </h2>
            </div>
          </div>

          <p style={{ fontSize: '0.9375rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {active.summary}
          </p>

          {/* Do List */}
          <div style={{
            background: 'rgba(48, 164, 108, 0.08)',
            border: '1px solid rgba(48, 164, 108, 0.25)',
            borderRadius: 'var(--radius-md)',
            padding: '1.25rem',
          }}>
            <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <CheckCircle2 size={16} /> What You Should Do:
            </h3>
            <ul style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--text-primary)' }}>
              {active.doList.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>

          {/* Don't List */}
          <div style={{
            background: 'rgba(229, 72, 77, 0.08)',
            border: '1px solid rgba(229, 72, 77, 0.25)',
            borderRadius: 'var(--radius-md)',
            padding: '1.25rem',
          }}>
            <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-danger)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <AlertOctagon size={16} /> Things to Avoid:
            </h3>
            <ul style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--text-primary)' }}>
              {active.dontList.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>

          {/* Action Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
              Have a specific question about your situation?
            </span>
            <Button size="sm" onClick={() => navigate('/copilot')}>
              Chat with AI Security Assistant <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
