import { useState, useEffect } from 'react';
import {
  X,
  Volume2,
  VolumeX,
  Phone,
  Shield,
  AlertTriangle,
  CheckCircle,
  Users,
  Lock,
  Type
} from 'lucide-react';
import { Button } from '@/components/ui';

interface SeniorSafetyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SeniorSafetyModal({ isOpen, onClose }: SeniorSafetyModalProps) {
  const [largeText, setLargeText] = useState(false);
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Stop speech if modal closes
  useEffect(() => {
    if (!isOpen && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const contentEn = {
    title: 'Senior Citizen Cyber Safety Guide',
    subtitle: 'Simple, trusted guidance to protect your savings and personal information.',
    speechText: 'Hello. Remember these simple rules to stay safe online: First, your bank will never ask for your password or OTP over the phone. Second, never click on links in SMS messages about KYC or electricity bills. Third, if you ever feel unsure, hang up and call 1 9 3 0 or ask a family member.',
    rules: [
      {
        icon: Lock,
        title: 'Banks Never Ask for Your OTP or PIN',
        desc: 'No genuine bank manager, police officer, or government official will ever call you to ask for your One-Time Password (OTP) or ATM PIN.',
      },
      {
        icon: AlertTriangle,
        title: 'Ignore Urgent "Account Blocked" Messages',
        desc: 'Scammers send frightening messages saying your bank account or electricity will be disconnected today. Do not panic and do not click their links.',
      },
      {
        icon: Phone,
        title: 'Verify Using Official Numbers Only',
        desc: 'Always call the phone number printed on the back of your bank debit card or visit your local branch in person.',
      },
      {
        icon: Users,
        title: 'Ask a Family Member Before Sending Money',
        desc: 'If anyone asks you to install any app (like AnyDesk or TeamViewer) or send money immediately, stop and show the message to a trusted family member.',
      },
    ],
    helplineTitle: 'Need Immediate Help?',
    helplineText: 'Call the National Cybercrime Helpline toll-free at 1930. They will help freeze unauthorized transactions.',
  };

  const contentHi = {
    title: 'वरिष्ठ नागरिक साइबर सुरक्षा मार्गदर्शिका',
    subtitle: 'अपनी बचत और व्यक्तिगत जानकारी को सुरक्षित रखने के सरल और भरोसेमंद नियम।',
    speechText: 'नमस्ते। ऑनलाइन सुरक्षित रहने के लिए इन सरल नियमों को याद रखें: पहला, आपका बैंक कभी भी फोन पर आपसे ओटीपी या पासवर्ड नहीं मांगेगा। दूसरा, केवाईसी या बिजली बिल से संबंधित अनजान एसएमएस लिंक पर क्लिक न करें। तीसरा, किसी भी संदेह की स्थिति में तुरंत 1930 पर कॉल करें या परिवार के सदस्य से बात करें।',
    rules: [
      {
        icon: Lock,
        title: 'बैंक कभी भी आपका OTP या PIN नहीं मांगता',
        desc: 'कोई भी असली बैंक अधिकारी, पुलिस या सरकारी कर्मचारी फोन पर आपका वन-टाइम पासवर्ड (OTP) या एटीएम पिन नहीं पूछेगा।',
      },
      {
        icon: AlertTriangle,
        title: '"खाता बंद होने" वाले फर्जी संदेशों से सावधान रहें',
        desc: 'धोखेबाज डराने वाले संदेश भेजते हैं कि आपका खाता या बिजली आज बंद हो जाएगी। घबराएं नहीं और किसी भी लिंक पर क्लिक न करें।',
      },
      {
        icon: Phone,
        title: 'केवल आधिकारिक नंबरों पर ही कॉल करें',
        desc: 'हमेशा अपने बैंक एटीएम कार्ड के पीछे लिखे फोन नंबर पर कॉल करें या सीधे अपनी बैंक शाखा जाएं।',
      },
      {
        icon: Users,
        title: 'पैसे भेजने से पहले परिवार के किसी सदस्य से पूछें',
        desc: 'यदि कोई आपको कोई ऐप इंस्टॉल करने या तुरंत पैसे भेजने को कहे, तो रुकें और अपने परिवार के किसी सदस्य को दिखाएं।',
      },
    ],
    helplineTitle: 'तुरंत सहायता की आवश्यकता है?',
    helplineText: 'राष्ट्रीय साइबर अपराध हेल्पलाइन नंबर 1930 पर निशुल्क कॉल करें। वे अनधिकृत लेन-देन को रोकने में सहायता करेंगे।',
  };

  const c = language === 'en' ? contentEn : contentHi;

  const toggleSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(c.speechText);
      utterance.rate = 0.9; // Slower, clearer speech
      if (language === 'hi') utterance.lang = 'hi-IN';
      else utterance.lang = 'en-IN';

      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(6px)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'var(--bg-surface)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-default)',
          maxWidth: '680px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: 'var(--shadow-lg)',
          padding: largeText ? '2rem' : '1.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-accent)', marginBottom: '0.35rem' }}>
              <Shield size={largeText ? 20 : 16} />
              <span style={{ fontSize: largeText ? '0.875rem' : '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Simple & Clear Senior Protection
              </span>
            </div>
            <h2 style={{ fontSize: largeText ? '1.75rem' : '1.375rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              {c.title}
            </h2>
            <p style={{ fontSize: largeText ? '1.0625rem' : '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              {c.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost btn-sm"
            style={{ padding: '0.35rem', borderRadius: '50%' }}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Accessibility & Language Controls */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          padding: '0.75rem 1rem',
          background: 'var(--bg-hover)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)',
        }}>
          {/* Read Aloud Button */}
          <button
            type="button"
            onClick={toggleSpeech}
            className={`btn btn-sm ${isSpeaking ? 'btn-primary' : 'btn-secondary'}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: largeText ? '0.9375rem' : '0.8125rem' }}
          >
            {isSpeaking ? <VolumeX size={16} /> : <Volume2 size={16} />}
            <span>{isSpeaking ? 'Stop Reading' : 'Read Aloud to Me'}</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {/* Language Switch */}
            <div style={{ display: 'flex', background: 'var(--bg-surface)', padding: '0.15rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)' }}>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                style={{
                  padding: '0.25rem 0.6rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  borderRadius: 'var(--radius-xs)',
                  background: language === 'en' ? 'var(--color-accent)' : 'transparent',
                  color: language === 'en' ? '#FFFFFF' : 'var(--text-secondary)',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                style={{
                  padding: '0.25rem 0.6rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  borderRadius: 'var(--radius-xs)',
                  background: language === 'hi' ? 'var(--color-accent)' : 'transparent',
                  color: language === 'hi' ? '#FFFFFF' : 'var(--text-secondary)',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                हिन्दी
              </button>
            </div>

            {/* Large Text Toggle */}
            <button
              type="button"
              onClick={() => setLargeText(!largeText)}
              className="btn btn-secondary btn-sm"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.75rem',
                background: largeText ? 'var(--color-accent-subtle)' : undefined,
                borderColor: largeText ? 'var(--color-accent-border)' : undefined,
                color: largeText ? 'var(--color-accent)' : undefined,
              }}
              title="Toggle Large Text Mode"
            >
              <Type size={14} />
              <span>{largeText ? 'Normal Font' : 'Large Font (बड़ा फॉन्ट)'}</span>
            </button>
          </div>
        </div>

        {/* 4 Golden Rules List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
          {c.rules.map((rule, idx) => {
            const Icon = rule.icon;
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  gap: '1rem',
                  alignItems: 'flex-start',
                  padding: largeText ? '1.125rem' : '0.875rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-base)',
                  border: '1px solid var(--border-default)',
                }}
              >
                <div style={{
                  width: largeText ? 42 : 36,
                  height: largeText ? 42 : 36,
                  borderRadius: '50%',
                  background: 'var(--color-accent-subtle)',
                  color: 'var(--color-accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: '0.125rem',
                }}>
                  <Icon size={largeText ? 20 : 16} />
                </div>
                <div>
                  <h3 style={{ fontSize: largeText ? '1.125rem' : '0.9375rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                    {rule.title}
                  </h3>
                  <p style={{ fontSize: largeText ? '1rem' : '0.8125rem', color: 'var(--text-secondary)', marginTop: '0.25rem', lineHeight: 1.5 }}>
                    {rule.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Emergency Helpline Box */}
        <div style={{
          padding: '1rem 1.25rem',
          borderRadius: 'var(--radius-md)',
          background: 'var(--color-critical-bg)',
          border: '1px solid var(--color-critical-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
        }}>
          <div>
            <div style={{ fontSize: largeText ? '1.0625rem' : '0.875rem', fontWeight: 700, color: 'var(--color-critical-text)' }}>
              {c.helplineTitle}
            </div>
            <div style={{ fontSize: largeText ? '0.9375rem' : '0.75rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
              {c.helplineText}
            </div>
          </div>
          <a
            href="tel:1930"
            className="btn btn-primary"
            style={{
              background: 'var(--color-critical)',
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontWeight: 700,
              fontSize: largeText ? '1rem' : '0.875rem',
              textDecoration: 'none',
            }}
          >
            <Phone size={16} />
            <span>Dial 1930 (Free)</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export default SeniorSafetyModal;
