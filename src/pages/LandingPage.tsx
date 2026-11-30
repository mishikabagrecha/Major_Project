import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Shield,
  Volume2,
  VolumeX,
  Play,
  Pause,
  ArrowRight,
  ChevronRight,
  Smartphone,
  Users,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Search,
  ExternalLink,
  Phone,
  Building2,
  HeartHandshake,
  Copy,
  Check,
  Send,
  Globe,
  Subtitles,
  Maximize2,
  RotateCcw,
  Eye
} from 'lucide-react';
import { Button, ThemeToggle, SeverityBadge } from '@/components/ui';
import { useAuthStore } from '@/store/authStore';
import { incidentApi } from '@/services/apiClient';
import { SeniorSafetyModal } from '@/components/landing/SeniorSafetyModal';
import { ChildSafetyModal } from '@/components/landing/ChildSafetyModal';
import type { IncidentAnalysis } from '@/types';

type RegionalLang = 'hi' | 'en' | 'ta' | 'te' | 'bn';

const LANGUAGES: { code: RegionalLang; name: string; native: string }[] = [
  { code: 'hi', name: 'Hindi', native: '🇮🇳 हिन्दी' },
  { code: 'en', name: 'English', native: '🇮🇳 English' },
  { code: 'ta', name: 'Tamil', native: '🇮🇳 தமிழ்' },
  { code: 'te', name: 'Telugu', native: '🇮🇳 తెలుగు' },
  { code: 'bn', name: 'Bengali', native: '🇮🇳 বাংলা' },
];

const SUBTITLES: Record<RegionalLang, string[]> = {
  hi: [
    "घर पर बैठा एक साधारण भारतीय परिवार।",
    "अचानक पिता के फोन पर आया फर्जी बैंक मैसेज।",
    "बेटी ने तुरंत रोका और धोखाधड़ी से बचाया।",
    "दोनों ने मिलकर साइबर सुरक्षा पोर्टल पर शिकायत दर्ज की।",
    "एआई ने तुरंत जांच कर खतरे की पुष्टि की।",
    "परिवार की मेहनत की कमाई सुरक्षित बच गई।",
    "साइबर शील्ड — डिजिटल सुरक्षा का सच्चा भरोसा।"
  ],
  en: [
    "An ordinary Indian family, relaxing at home.",
    "Suddenly, a fake bank KYC message arrives.",
    "His daughter intervenes and prevents the scam.",
    "Together, they report the threat to the portal.",
    "AI instantly confirms the high-risk threat.",
    "Their hard-earned savings are safely protected.",
    "CyberShield — your shield against cyber crime."
  ],
  ta: [
    "வீட்டில் அமைதியாக இருக்கும் இந்தியக் குடும்பம்.",
    "திடீரென தந்தைக்கு வந்த போலி வங்கி குறுஞ்செய்தி.",
    "மகள் தடுத்து ஆபத்திலிருந்து காப்பாற்றுகிறாள்.",
    "இருவரும் சேர்ந்து போர்ட்டலில் புகார் செய்கிறார்கள்.",
    "ஏஐ அமைப்பு மோசடியை உறுதி செய்கிறது.",
    "குடும்பத்தின் சேமிப்பு பணம் பாதுகாக்கப்பட்டது.",
    "சைபர் ஷீல்ட் — உங்கள் நம்பகமான டிஜிட்டல் பாதுகாப்பு."
  ],
  te: [
    "ఇంట్లో ప్రశాంతంగా ఉన్న భారతీయ కుటుంబం.",
    "తండ్రి ఫోన్‌కు వచ్చిన నకిలీ బ్యాంక్ మెసేజ్.",
    "కూతురు గుర్తించి మోసాన్ని ఆపింది.",
    "ఇద్దరూ కలిసి పోర్టల్‌లో రిపోర్ట్ చేశారు.",
    "ఏఐ వ్యవస్థ ప్రమాదాన్ని ధృవీకరించింది.",
    "కుటుంబం యొక్క కష్టార్జితం రక్షించబడింది.",
    "సైబర్ షీల్డ్ — మీ డిజిటల్ భద్రతా కవచం."
  ],
  bn: [
    "বাড়িতে শান্তিতে থাকা একটি ভারতীয় পরিবার।",
    "হঠাৎ বাবার ফোনে ভুয়া ব্যাঙ্ক মেসেজ আসে।",
    "মেয়েটি সঙ্গে সঙ্গে বাবাকে সতর্ক করে বাঁচায়।",
    "দুজন মিলে পোর্টালে অভিযোগ দায়ের করে।",
    "এআই দ্রুত বিশ্লেষণ করে বিপদ নিশ্চিত করে।",
    "পরিবারের সারা জীবনের সঞ্চয় রক্ষা পেল।",
    "সাইবার শিল্ড — আপনার নির্ভরযোগ্য ডিজিটাল সুরক্ষা।"
  ]
};

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();

  // Video State (Audio is hardware-muxed directly inside the MP4 video for 100% stability)
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false); // Enable clear audio by default
  const [selectedLang, setSelectedLang] = useState<RegionalLang>('hi');
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [focusMode, setFocusMode] = useState(false); // Full video focus toggle
  const [currentSceneIdx, setCurrentSceneIdx] = useState(0);
  const [currentSceneLabel, setCurrentSceneLabel] = useState('Scene 1 · Indian Family at Home');
  const [videoProgress, setVideoProgress] = useState(0);

  // Modals
  const [seniorModalOpen, setSeniorModalOpen] = useState(false);
  const [childModalOpen, setChildModalOpen] = useState(false);

  // Interactive "What Happened?" State
  const [selectedIssue, setSelectedIssue] = useState<string>('suspicious_msg');

  // "Check Before You Click" Live Scanner State
  const [scannerInput, setScannerInput] = useState('');
  const [scannerLoading, setScannerLoading] = useState(false);
  const [scannerResult, setScannerResult] = useState<IncidentAnalysis | null>(null);
  const [scannerError, setScannerError] = useState('');
  const [copiedGuidance, setCopiedGuidance] = useState(false);

  // Track video time & update subtitles (25.20s total at 1.25x speed)
  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const t = videoRef.current.currentTime;
    const dur = videoRef.current.duration || 25.2;
    setVideoProgress((t / dur) * 100);

    let idx = 0;
    if (t < 3.6) {
      idx = 0;
      setCurrentSceneLabel('Scene 1 · Indian Family at Home');
    } else if (t < 7.2) {
      idx = 1;
      setCurrentSceneLabel('Scene 2 · Bank KYC SMS Threat');
    } else if (t < 10.8) {
      idx = 2;
      setCurrentSceneLabel('Scene 3 · Daughter Intervenes');
    } else if (t < 14.4) {
      idx = 3;
      setCurrentSceneLabel('Scene 4 · Reporting to Portal');
    } else if (t < 18.0) {
      idx = 4;
      setCurrentSceneLabel('Scene 5 · AI Threat Analysis');
    } else if (t < 21.6) {
      idx = 5;
      setCurrentSceneLabel('Scene 6 · Family Protected & Relieved');
    } else {
      idx = 6;
      setCurrentSceneLabel('Scene 7 · Defence Cyber Safety Portal');
    }
    setCurrentSceneIdx(idx);
  };

  const handleVideoPlay = () => setIsPlaying(true);
  const handleVideoPause = () => setIsPlaying(false);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (!nextMuted && videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
      }
    }
  };

  const handleLanguageChange = (lang: RegionalLang) => {
    setSelectedLang(lang);
    if (videoRef.current) {
      const t = videoRef.current.currentTime;
      const wasPlaying = !videoRef.current.paused;
      videoRef.current.src = `/videos/cyber-safety-story-${lang}.mp4`;
      videoRef.current.currentTime = t;
      videoRef.current.muted = isMuted;
      if (wasPlaying) {
        videoRef.current.play().catch(() => {});
      }
    }
  };

  const handleReplay = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = 0;
    videoRef.current.play().catch(() => {});
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Run live triage check on homepage
  const handleCheckMessage = async (customText?: string) => {
    const textToCheck = customText !== undefined ? customText : scannerInput;
    if (!textToCheck.trim()) {
      setScannerError('Please enter a message or link to check.');
      return;
    }
    setScannerLoading(true);
    setScannerError('');
    setScannerResult(null);

    try {
      const res = await incidentApi.runTriage({
        title: 'Public Portal Risk Check',
        description: textToCheck,
        category: 'phishing',
      });
      if (res.ok && res.data) {
        setScannerResult(res.data);
      } else {
        setScannerError(res.error?.message || 'Unable to scan message. Please try again.');
      }
    } catch (err: any) {
      setScannerError('Failed to analyze message. Please try again.');
    } finally {
      setScannerLoading(false);
    }
  };

  const handleCopyGuidance = () => {
    if (!scannerResult) return;
    const text = `CyberShield Safety Advice:\nThreat: ${scannerResult.predictedCategory}\nSummary: ${scannerResult.plainLanguageExplanation}\nRecommended Steps:\n` +
      scannerResult.recommendedActions.map((a, i) => `${i + 1}. ${a.action}`).join('\n');
    navigator.clipboard.writeText(text);
    setCopiedGuidance(true);
    setTimeout(() => setCopiedGuidance(false), 2000);
  };

  // What Happened options mapping
  const issueGuides: Record<string, {
    title: string;
    advice: string;
    actions: string[];
    buttonText: string;
    onAction: () => void;
  }> = {
    suspicious_msg: {
      title: 'Received a Suspicious Message or Link?',
      advice: 'Never click the link or reply to the sender. Genuine banks and government bodies do not demand immediate action via informal text messages.',
      actions: [
        'Do not click embedded links or download attached files',
        'Check the link in our safety scanner below',
        'Forward fraudulent mobile numbers to 1909 or Chakshu portal',
      ],
      buttonText: 'Check This Message Below',
      onAction: () => scrollToSection('check-section'),
    },
    online_scam: {
      title: 'Suspect an Online Scam or Fraud?',
      advice: 'If money was transferred or financial details shared, immediately contact your bank within the "Golden Hour" to freeze transactions.',
      actions: [
        'Call your bank helpline immediately to lock debit cards and netbanking',
        'Dial 1930 (National Cybercrime Reporting Helpline)',
        'Take screenshots of payment transaction IDs and chat logs',
      ],
      buttonText: 'Report Incident to Portal',
      onAction: () => navigate(isAuthenticated ? '/incidents/report' : '/login'),
    },
    account_access: {
      title: 'Unauthorized Account Access or Password Lockout?',
      advice: 'If you suspect someone else logged into your email, social media, or banking portal, act quickly to regain control.',
      actions: [
        'Use "Forgot Password" to reset credentials via verified phone number',
        'Log out of all other devices in security settings',
        'Turn on Multi-Factor Authentication (OTP / Authenticator App)',
      ],
      buttonText: 'Get Account Recovery Steps',
      onAction: () => scrollToSection('learn-safety'),
    },
    online_harassment: {
      title: 'Facing Online Harassment or Defamation?',
      advice: 'You are not alone. Do not delete offensive messages—save them as legal evidence. You have the right to protection under Indian IT law.',
      actions: [
        'Capture clear screenshots with timestamps and profile usernames',
        'Block the offending accounts and report them within the app',
        'Report to cybercrime.gov.in or call women/child safety helplines',
      ],
      buttonText: 'View Emergency Contacts',
      onAction: () => scrollToSection('urgent-help'),
    },
    learn_safety: {
      title: 'Want to Learn Proactive Cyber Safety?',
      advice: 'Simple awareness protects you against 95% of online frauds. Explore interactive checklists and safety quizzes for your whole family.',
      actions: [
        'Learn how to create uncrackable passphrases',
        'Spot fake bank URLs and imposter websites',
        'Protect your children and elderly parents online',
      ],
      buttonText: 'Explore Safety Guides',
      onAction: () => scrollToSection('learn-safety'),
    },
  };

  const currentGuide = issueGuides[selectedIssue];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)', display: 'flex', flexDirection: 'column' }}>

      {/* ─── Sticky Accessible Header ───────────────────────────────────────── */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.75rem 2rem',
        background: 'rgba(16, 19, 24, 0.94)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
      }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
          <div className="sidebar-logo-icon" style={{ width: 32, height: 32 }}>
            <Shield size={17} strokeWidth={2.4} />
          </div>
          <div>
            <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#FFFFFF', letterSpacing: '-0.01em', display: 'block', lineHeight: 1.2 }}>
              CyberShield AI
            </span>
            <span style={{ fontSize: '0.625rem', color: 'rgba(255, 255, 255, 0.65)', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
              Safety & Incident Web Portal
            </span>
          </div>
        </Link>

        {/* Navigation Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => scrollToSection('audience-section')}
            style={{ color: '#E2E8F0', fontSize: '0.8125rem' }}
          >
            Who We Help
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => scrollToSection('check-section')}
            style={{ color: '#E2E8F0', fontSize: '0.8125rem' }}
          >
            Check a Message
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => scrollToSection('urgent-help')}
            style={{ color: '#E2E8F0', fontSize: '0.8125rem' }}
          >
            Helpline (1930)
          </button>

          <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.2)' }} />

          <ThemeToggle />

          {isAuthenticated ? (
            <Button
              onClick={() => navigate(user?.role === 'analyst' || user?.role === 'admin' ? '/analyst' : '/dashboard')}
              variant="primary"
              size="sm"
            >
              Open Workspace <ChevronRight size={14} />
            </Button>
          ) : (
            <Button onClick={() => navigate('/login')} variant="secondary" size="sm" style={{ background: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.2)', color: '#FFFFFF' }}>
              Official Login
            </Button>
          )}
        </div>
      </header>

      <main style={{ flex: 1 }}>
        {/* ─── 1. FULL-FOCUS CRYSTAL-CLEAR CINEMATIC VIDEO HERO ────────────── */}
        <section style={{
          position: 'relative',
          minHeight: 'calc(100vh - 58px)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
          background: '#0B0D11',
          padding: '1.5rem',
        }}>
          {/* Background Video — 100% Ultra-Clear, Sharp, No Dimming Filter */}
          <video
            ref={videoRef}
            src={`/videos/cyber-safety-story-${selectedLang}.mp4`}
            poster="/images/cyber-safety-poster.jpg"
            autoPlay
            muted={isMuted}
            playsInline
            loop={true}
            preload="auto"
            onTimeUpdate={handleTimeUpdate}
            onPlay={handleVideoPlay}
            onPause={handleVideoPause}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center',
              zIndex: 1,
              filter: 'none', // FULL BRIGHTNESS & CLARITY
            }}
            aria-label="Cinematic video story of an Indian family discovering the cyber safety portal"
          />

          {/* Minimal Non-Intrusive Gradient Vignette — keeps center 85% of video crystal-clear */}
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(11, 13, 17, 0.45) 0%, rgba(11, 13, 17, 0) 25%, rgba(11, 13, 17, 0) 70%, rgba(11, 13, 17, 0.85) 100%)',
            zIndex: 2,
            pointerEvents: 'none',
          }} />

          {/* TOP BAR OVER VIDEO: Story Marker & Audio Language Controls */}
          <div style={{
            position: 'relative',
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            width: '100%',
            maxWidth: '1280px',
            margin: '0 auto',
          }}>
            {/* Live Scene Badge */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.4rem 0.85rem',
              borderRadius: 'var(--radius-full)',
              background: 'rgba(16, 19, 24, 0.85)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              color: '#FFFFFF',
              fontSize: '0.8125rem',
              fontWeight: 600,
              boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
            }}>
              <span style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: 'var(--color-success)',
                boxShadow: '0 0 10px var(--color-success)',
              }} />
              <span>{currentSceneLabel}</span>
            </div>

            {/* AUDIO & LANGUAGE SELECTOR BAR */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'rgba(16, 19, 24, 0.85)',
              backdropFilter: 'blur(10px)',
              padding: '0.35rem 0.6rem',
              borderRadius: 'var(--radius-full)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
            }}>
              {/* Sound Toggle Button */}
              <button
                type="button"
                onClick={toggleMute}
                style={{
                  background: isMuted ? 'transparent' : 'var(--color-accent)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: 'var(--radius-full)',
                  padding: '0.3rem 0.7rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  transition: 'background 0.2s',
                }}
                id="hero-sound-toggle-btn"
              >
                {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                <span>{isMuted ? 'Sound Off' : 'Sound On'}</span>
              </button>

              <div style={{ width: 1, height: 16, background: 'rgba(255,255,255,0.2)' }} />

              {/* Language Selector */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <Globe size={13} style={{ color: 'var(--color-accent)' }} />
                <span style={{ fontSize: '0.6875rem', color: '#CBD5E1', fontWeight: 600, textTransform: 'uppercase' }}>
                  Audio:
                </span>
                <select
                  value={selectedLang}
                  onChange={(e) => handleLanguageChange(e.target.value as RegionalLang)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.12)',
                    border: '1px solid rgba(255, 255, 255, 0.25)',
                    color: '#FFFFFF',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '0.2rem 0.5rem',
                    cursor: 'pointer',
                    outline: 'none',
                  }}
                  id="hero-language-selector"
                  aria-label="Select audio language"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code} style={{ background: '#171B22', color: '#FFFFFF' }}>
                      {l.native} ({l.name})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ width: 1, height: 16, background: 'rgba(255,255,255,0.2)' }} />

              {/* CC Subtitles Toggle */}
              <button
                type="button"
                onClick={() => setSubtitlesEnabled(!subtitlesEnabled)}
                style={{
                  background: subtitlesEnabled ? 'rgba(255, 255, 255, 0.18)' : 'transparent',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: 'var(--radius-xs)',
                  padding: '0.2rem 0.45rem',
                  fontSize: '0.6875rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                }}
                title="Toggle on-screen subtitles"
              >
                <Subtitles size={13} />
                <span>CC</span>
              </button>

              {/* Replay */}
              <button
                type="button"
                onClick={handleReplay}
                style={{
                  background: 'transparent',
                  color: '#CBD5E1',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.2rem',
                  display: 'flex',
                  alignItems: 'center',
                }}
                title="Replay video from start"
              >
                <RotateCcw size={14} />
              </button>

              {/* Focus Mode (Hides overlay for 100% video immersion) */}
              <button
                type="button"
                onClick={() => setFocusMode(!focusMode)}
                style={{
                  background: focusMode ? 'var(--color-accent)' : 'transparent',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: 'var(--radius-xs)',
                  padding: '0.25rem 0.45rem',
                  fontSize: '0.6875rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                }}
                title={focusMode ? 'Show text overlay' : 'Focus Mode: Watch video clearly'}
              >
                <Eye size={13} />
                <span>{focusMode ? 'Show Text' : 'Focus Video'}</span>
              </button>
            </div>
          </div>

          {/* ON-SCREEN CAPTION SUBTITLES (Synchronized with speech audio) */}
          {subtitlesEnabled && (
            <div style={{
              position: 'relative',
              zIndex: 10,
              maxWidth: '820px',
              margin: 'auto auto 1.5rem',
              textAlign: 'center',
              pointerEvents: 'none',
            }}>
              <div style={{
                display: 'inline-block',
                background: 'rgba(0, 0, 0, 0.8)',
                backdropFilter: 'blur(8px)',
                padding: '0.6rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: '#FFFFFF',
                fontSize: 'clamp(0.9375rem, 1.8vw, 1.125rem)',
                fontWeight: 600,
                lineHeight: 1.4,
                boxShadow: '0 6px 20px rgba(0, 0, 0, 0.5)',
                transition: 'all 0.25s ease',
              }}>
                🎙️ {SUBTITLES[selectedLang][currentSceneIdx]}
              </div>
            </div>
          )}

          {/* LOWER-THIRD CINEMATIC GLASS DOCK (Unobtrusive text & CTA buttons) */}
          {!focusMode && (
            <div style={{
              position: 'relative',
              zIndex: 10,
              width: '100%',
              maxWidth: '1080px',
              margin: '0 auto',
              background: 'rgba(16, 19, 24, 0.88)',
              backdropFilter: 'blur(16px)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              borderRadius: 'var(--radius-lg)',
              padding: '1.5rem 2rem',
              boxShadow: '0 12px 32px rgba(0, 0, 0, 0.6)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}>
              {/* Progress Line */}
              <div style={{
                width: '100%',
                height: 3,
                background: 'rgba(255, 255, 255, 0.15)',
                borderRadius: 2,
                overflow: 'hidden',
              }}>
                <div style={{
                  width: `${videoProgress}%`,
                  height: '100%',
                  background: 'var(--color-accent)',
                  transition: 'width 0.2s linear',
                }} />
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1.25rem',
              }}>
                <div style={{ flex: 1, minWidth: 300 }}>
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    color: '#82B5F9',
                    fontSize: '0.6875rem',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    marginBottom: '0.25rem',
                  }}>
                    <Shield size={13} />
                    <span>YOUR DIGITAL SAFETY, OUR PRIORITY</span>
                  </div>
                  <h1 style={{
                    fontSize: 'clamp(1.5rem, 2.8vw, 2.125rem)',
                    fontWeight: 800,
                    color: '#FFFFFF',
                    margin: '0 0 0.35rem',
                    letterSpacing: '-0.02em',
                    lineHeight: 1.2,
                  }}>
                    Stay Safe in a Digital World.
                  </h1>
                  <p style={{
                    fontSize: '0.9375rem',
                    color: 'rgba(255, 255, 255, 0.85)',
                    margin: 0,
                    lineHeight: 1.5,
                  }}>
                    Received a suspicious message? Worried about an online scam? Get simple guidance, check potential risks, and learn what to do next.
                  </p>
                </div>

                {/* Primary Actions */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => scrollToSection('check-section')}
                    style={{
                      fontSize: '0.9375rem',
                      padding: '0.75rem 1.35rem',
                      borderRadius: 'var(--radius-full)',
                      boxShadow: '0 6px 20px rgba(36, 95, 199, 0.4)',
                    }}
                    id="hero-check-message-btn"
                  >
                    <Search size={16} />
                    <span>Check a Suspicious Message</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => navigate(isAuthenticated ? '/incidents/report' : '/login')}
                    style={{
                      fontSize: '0.9375rem',
                      padding: '0.75rem 1.35rem',
                      borderRadius: 'var(--radius-full)',
                      background: 'rgba(255, 255, 255, 0.1)',
                      borderColor: 'rgba(255, 255, 255, 0.25)',
                      color: '#FFFFFF',
                    }}
                    id="hero-report-incident-btn"
                  >
                    <Shield size={16} />
                    <span>Report a Cyber Incident</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToSection('learn-safety')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#E2E8F0',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      textDecoration: 'underline',
                      textUnderlineOffset: '3px',
                      padding: '0.5rem',
                    }}
                  >
                    <span>Learn How to Stay Safe</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ─── 2. AUDIENCE SELECTION SECTION ─────────────────────────────────── */}
        <section
          id="audience-section"
          style={{
            padding: '5rem 1.5rem',
            maxWidth: '1120px',
            margin: '0 auto',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-accent)' }}>
              Choose Your Support
            </span>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.375rem)', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.35rem', letterSpacing: '-0.02em' }}>
              How Can We Help You Today?
            </h2>
            <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', maxWidth: '520px', margin: '0.5rem auto 0' }}>
              Choose the help that best fits your needs.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '1.5rem' }}>
            {/* Card 1: Senior Citizens */}
            <div className="card" style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '1.75rem',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-default)',
              transition: 'transform 0.2s, box-shadow 0.2s',
            }}>
              <div>
                <div style={{
                  width: 44,
                  height: 44,
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(245, 166, 35, 0.12)',
                  color: 'var(--color-medium)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem',
                }}>
                  <Users size={22} />
                </div>
                <span style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-medium)' }}>
                  For Senior Citizens
                </span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.25rem', marginBottom: '0.5rem' }}>
                  Stay Safe from Online Scams
                </h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1.25rem' }}>
                  Simple, step-by-step help to identify suspicious messages, fake bank calls, and online fraud.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--color-success)' }} />
                    <span>Large-text mode for easy reading</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--color-success)' }} />
                    <span>Available in Hindi and English</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--color-success)' }} />
                    <span>Simple explanations without jargon</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--color-success)' }} />
                    <span>Read-aloud audio instructions</span>
                  </div>
                </div>
              </div>

              <Button
                onClick={() => setSeniorModalOpen(true)}
                variant="secondary"
                style={{ width: '100%', justifyContent: 'center' }}
                id="audience-senior-btn"
              >
                <span>Get Simple Help</span>
                <ChevronRight size={14} />
              </Button>
            </div>

            {/* Card 2: Children and Parents */}
            <div className="card" style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '1.75rem',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-default)',
              transition: 'transform 0.2s, box-shadow 0.2s',
            }}>
              <div>
                <div style={{
                  width: 44,
                  height: 44,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-accent-subtle)',
                  color: 'var(--color-accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem',
                }}>
                  <HeartHandshake size={22} />
                </div>
                <span style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-accent)' }}>
                  Children & Parents
                </span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.25rem', marginBottom: '0.5rem' }}>
                  Stay Safe Online
                </h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1.25rem' }}>
                  Learn how to recognize online risks, protect personal information, and get help when something feels wrong.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--color-success)' }} />
                    <span>Interactive quiz for kids</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--color-success)' }} />
                    <span>Cyberbullying protection guide</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--color-success)' }} />
                    <span>Gaming and social media safety</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--color-success)' }} />
                    <span>Parent guidance and 1098 Childline link</span>
                  </div>
                </div>
              </div>

              <Button
                onClick={() => setChildModalOpen(true)}
                variant="secondary"
                style={{ width: '100%', justifyContent: 'center' }}
                id="audience-child-btn"
              >
                <span>Explore Child Safety</span>
                <ChevronRight size={14} />
              </Button>
            </div>

            {/* Card 3: Everyone */}
            <div className="card" style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '1.75rem',
              borderRadius: 'var(--radius-lg)',
              border: '2px solid var(--color-accent-border)',
              background: 'var(--bg-elevated)',
              transition: 'transform 0.2s, box-shadow 0.2s',
            }}>
              <div>
                <div style={{
                  width: 44,
                  height: 44,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-accent)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem',
                }}>
                  <Shield size={22} />
                </div>
                <span style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-accent)' }}>
                  Citizens & Families
                </span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.25rem', marginBottom: '0.5rem' }}>
                  Check and Report a Cyber Issue
                </h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1.25rem' }}>
                  Check a suspicious message, learn about possible risks, or report an incident.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--color-success)' }} />
                    <span>Suspicious-message checker</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--color-success)' }} />
                    <span>Safe incident reporting workflow</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--color-success)' }} />
                    <span>Actionable safety recommendations</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--color-success)' }} />
                    <span>Personal report tracking</span>
                  </div>
                </div>
              </div>

              <Button
                onClick={() => scrollToSection('check-section')}
                variant="primary"
                style={{ width: '100%', justifyContent: 'center' }}
                id="audience-everyone-btn"
              >
                <span>Get Started</span>
                <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        </section>

        {/* ─── 3. INTERACTIVE "WHAT HAPPENED?" SELECTOR ────────────────────── */}
        <section style={{
          padding: '4.5rem 1.5rem',
          background: 'var(--bg-surface)',
          borderTop: '1px solid var(--border-default)',
          borderBottom: '1px solid var(--border-default)',
        }}>
          <div style={{ maxWidth: '960px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-accent)' }}>
                Personalized Immediate Help
              </span>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.35rem' }}>
                Tell Us What Happened
              </h2>
              <p style={{ fontSize: '0.9375rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Select the situation that matches your experience for immediate, practical steps.
              </p>
            </div>

            {/* Situation Radio Chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.625rem', justifyContent: 'center', marginBottom: '2rem' }}>
              {[
                { id: 'suspicious_msg', label: 'I received a suspicious message.' },
                { id: 'online_scam', label: 'I think I encountered an online scam.' },
                { id: 'account_access', label: 'Someone accessed my account.' },
                { id: 'online_harassment', label: 'I am being harassed online.' },
                { id: 'learn_safety', label: 'I want to learn about cyber safety.' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedIssue(item.id)}
                  style={{
                    padding: '0.625rem 1.125rem',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: selectedIssue === item.id ? 'var(--color-accent)' : 'var(--bg-base)',
                    color: selectedIssue === item.id ? '#FFFFFF' : 'var(--text-secondary)',
                    border: `1px solid ${selectedIssue === item.id ? 'var(--color-accent)' : 'var(--border-default)'}`,
                    transition: 'all 0.15s ease',
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Selected Guidance Box */}
            <div className="card" style={{
              padding: '2rem',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-default)',
              background: 'var(--bg-base)',
            }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                {currentGuide.title}
              </h3>
              <p style={{ fontSize: '0.9375rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '1.25rem' }}>
                {currentGuide.advice}
              </p>

              <div style={{ marginBottom: '1.5rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
                  Recommended First Steps:
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {currentGuide.actions.map((act, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                      <span style={{
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        background: 'var(--color-accent-subtle)',
                        color: 'var(--color-accent)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.6875rem',
                        fontWeight: 700,
                        flexShrink: 0,
                      }}>
                        {idx + 1}
                      </span>
                      <span>{act}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Button onClick={currentGuide.onAction} variant="primary">
                  <span>{currentGuide.buttonText}</span>
                  <ArrowRight size={14} />
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 4. "CHECK BEFORE YOU CLICK" LIVE INTERACTIVE MESSAGE CHECKER ─── */}
        <section
          id="check-section"
          style={{
            padding: '5rem 1.5rem',
            maxWidth: '960px',
            margin: '0 auto',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-accent)' }}>
              Check Before You Click
            </span>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.25rem)', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.35rem' }}>
              Is This Message Safe? Let's Check.
            </h2>
            <p style={{ fontSize: '0.9375rem', color: 'var(--text-secondary)', maxWidth: '560px', margin: '0.5rem auto 0' }}>
              Paste any suspicious SMS, email text, or website link to understand what risks it may pose before you click.
            </p>
          </div>

          <div className="card" style={{
            padding: '2rem',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-default)',
            background: 'var(--bg-surface)',
            boxShadow: 'var(--shadow-md)',
          }}>
            {/* Quick Test Presets */}
            <div style={{ marginBottom: '1.25rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
                Or try a realistic sample scenario:
              </span>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    const text = 'ALERT: Dear Customer, Your SBI Bank account KYC will be suspended today. Click here to update immediately: http://sbi-kyc-verify.top';
                    setScannerInput(text);
                    handleCheckMessage(text);
                  }}
                  style={{ fontSize: '0.75rem' }}
                >
                  Bank KYC Expiry Alert
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    const text = 'Dear consumer, electricity power will be disconnected tonight at 9:30 PM because previous bill was not updated. Immediately call electricity officer at 9876543210.';
                    setScannerInput(text);
                    handleCheckMessage(text);
                  }}
                  style={{ fontSize: '0.75rem' }}
                >
                  Electricity Bill Power Cut SMS
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    const text = 'Congratulations! You have won Rs 25,00,000 in KBC Lucky Draw. To claim your lottery prize, send your Aadhaar card and Rs 1,500 registration fee to UPI ID kbc-prize@fakebank.';
                    setScannerInput(text);
                    handleCheckMessage(text);
                  }}
                  style={{ fontSize: '0.75rem' }}
                >
                  Lottery Prize Claim Scam
                </button>
              </div>
            </div>

            {/* Input Box */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <textarea
                className="form-textarea"
                rows={4}
                value={scannerInput}
                onChange={(e) => setScannerInput(e.target.value)}
                placeholder="Paste the suspicious message, SMS text, or website link here…"
                style={{ fontSize: '0.9375rem', lineHeight: 1.5 }}
                id="scanner-input-textarea"
              />

              {scannerError && (
                <div style={{ fontSize: '0.8125rem', color: 'var(--color-critical-text)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <AlertTriangle size={14} />
                  <span>{scannerError}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <Button
                  onClick={() => handleCheckMessage()}
                  loading={scannerLoading}
                  disabled={scannerLoading}
                  id="scanner-submit-btn"
                >
                  <Search size={15} />
                  <span>Check Message for Risks</span>
                </Button>

                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  🔒 Strings evaluated locally. Never connects or triggers untrusted links.
                </span>
              </div>
            </div>

            {/* Assessment Result Box */}
            {scannerResult && (
              <div style={{
                marginTop: '1.5rem',
                padding: '1.5rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-base)',
                border: '1px solid var(--border-default)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Risk Assessment:
                    </span>
                    <SeverityBadge severity={scannerResult.predictedSeverity} />
                    <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                      Category: <strong>{scannerResult.predictedCategory}</strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyGuidance}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    {copiedGuidance ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedGuidance ? 'Guidance Copied!' : 'Copy Advice'}</span>
                  </button>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                    Why This Message Is Suspicious:
                  </h4>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                    {scannerResult.plainLanguageExplanation}
                  </p>
                </div>

                {/* Extracted indicators */}
                {scannerResult.suspiciousIndicators.length > 0 && (
                  <div style={{ marginBottom: '1rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', marginBottom: '0.4rem' }}>
                      Detected Indicators:
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {scannerResult.suspiciousIndicators.map((ind, i) => (
                        <div key={i} style={{ padding: '0.4rem 0.65rem', borderRadius: 'var(--radius-xs)', background: 'var(--bg-hover)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--color-critical-text)' }}>
                          ⚠️ {ind.value} ({ind.note})
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recommended Safety Actions */}
                <div style={{ marginBottom: '1.25rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', marginBottom: '0.4rem' }}>
                    What You Should Do Now:
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {scannerResult.recommendedActions.slice(0, 3).map((act, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-primary)' }}>
                        <CheckCircle2 size={14} style={{ color: 'var(--color-success)', flexShrink: 0 }} />
                        <span>{act.action}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* CTA to formal report */}
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <Button
                    size="sm"
                    onClick={() => navigate(isAuthenticated ? '/incidents/report' : '/login')}
                  >
                    <Send size={13} />
                    <span>Submit Formal Incident Report</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate('/copilot')}
                  >
                    Open in Full Copilot Workspace
                  </Button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ─── 5. HOW IT WORKS SECTION ───────────────────────────────────────── */}
        <section style={{
          padding: '4.5rem 1.5rem',
          background: 'var(--bg-surface)',
          borderTop: '1px solid var(--border-default)',
          borderBottom: '1px solid var(--border-default)',
        }}>
          <div style={{ maxWidth: '960px', margin: '0 auto', textAlign: 'center' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-accent)' }}>
              Simple Three-Step Protection
            </span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.35rem', marginBottom: '2.5rem' }}>
              How It Works
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem', textAlign: 'left' }}>
              <div className="card" style={{ padding: '1.5rem' }}>
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: 'var(--color-accent)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.9375rem',
                  marginBottom: '1rem',
                }}>
                  1
                </div>
                <h3 style={{ fontSize: '1.0625rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  Check
                </h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Paste any suspicious SMS, message link, or describe what happened in your own words.
                </p>
              </div>

              <div className="card" style={{ padding: '1.5rem' }}>
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: 'var(--color-accent)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.9375rem',
                  marginBottom: '1rem',
                }}>
                  2
                </div>
                <h3 style={{ fontSize: '1.0625rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  Get Guidance
                </h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Receive immediate, plain-language guidance explaining whether it is a scam and what steps to take.
                </p>
              </div>

              <div className="card" style={{ padding: '1.5rem' }}>
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: 'var(--color-accent)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.9375rem',
                  marginBottom: '1rem',
                }}>
                  3
                </div>
                <h3 style={{ fontSize: '1.0625rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  Take Action
                </h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Follow the step-by-step checklist to secure your phone, block numbers, or file an institutional incident report.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 6. LEARN CYBER SAFETY SECTION ─────────────────────────────────── */}
        <section
          id="learn-safety"
          style={{
            padding: '5rem 1.5rem',
            maxWidth: '1080px',
            margin: '0 auto',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-accent)' }}>
              Awareness & Knowledge
            </span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.35rem' }}>
              Learn How to Stay Safe Online
            </h2>
            <p style={{ fontSize: '0.9375rem', color: 'var(--text-secondary)', maxWidth: '540px', margin: '0.5rem auto 0' }}>
              Short, practical habits to protect your money, identity, and family.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ width: 36, height: 36, borderRadius: 'var(--radius-sm)', background: 'var(--color-accent-subtle)', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.875rem' }}>
                <Lock size={18} />
              </div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                How to Spot Fake Bank Messages
              </h3>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '0.75rem' }}>
                Banks in India use official headers (like VM-HDFCBK or AX-SBIINB) and never send links asking you to input account numbers, debit card expiry dates, or passwords.
              </p>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-accent)', fontWeight: 600 }}>Tip: Check official bank apps only.</span>
            </div>

            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ width: 36, height: 36, borderRadius: 'var(--radius-sm)', background: 'rgba(245, 166, 35, 0.12)', color: 'var(--color-medium)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.875rem' }}>
                <Smartphone size={18} />
              </div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                UPI & Payment Safety Rule
              </h3>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '0.75rem' }}>
                Remember: you NEVER need to enter your UPI PIN to RECEIVE money. Entering your UPI PIN always DEDUCTS money from your bank account.
              </p>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-medium)', fontWeight: 600 }}>Rule: PIN is only for sending money.</span>
            </div>

            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ width: 36, height: 36, borderRadius: 'var(--radius-sm)', background: 'var(--color-success-bg)', color: 'var(--color-success-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.875rem' }}>
                <CheckCircle2 size={18} />
              </div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                Avoid Remote Screen-Sharing Apps
              </h3>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '0.75rem' }}>
                Never install apps like AnyDesk, RustDesk, or TeamViewer if requested by a caller claiming to be customer care. They can see your OTPs live.
              </p>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-success-text)', fontWeight: 600 }}>Tip: Disconnect immediately if requested.</span>
            </div>
          </div>
        </section>

        {/* ─── 7. NEED URGENT HELP? (OFFICIAL HELPLINES) ────────────────────── */}
        <section
          id="urgent-help"
          style={{
            padding: '4rem 1.5rem',
            background: 'var(--color-critical-bg)',
            borderTop: '1px solid var(--color-critical-border)',
            borderBottom: '1px solid var(--color-critical-border)',
          }}
        >
          <div style={{ maxWidth: '960px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-critical-text)' }}>
                  Emergency Helpline
                </span>
                <h2 style={{ fontSize: '1.625rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.25rem' }}>
                  Need Urgent Help? Call 1930
                </h2>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', maxWidth: '580px', marginTop: '0.35rem', lineHeight: 1.5 }}>
                  If you have lost money to an online fraud within the last 24 hours, call the Indian National Cyber Crime Helpline at <strong>1930</strong> immediately to freeze unauthorized transactions.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <a
                  href="tel:1930"
                  className="btn btn-primary"
                  style={{
                    background: 'var(--color-critical)',
                    color: '#FFFFFF',
                    padding: '0.75rem 1.25rem',
                    borderRadius: 'var(--radius-md)',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontWeight: 700,
                  }}
                >
                  <Phone size={16} />
                  <span>Call 1930 Toll-Free</span>
                </a>

                <a
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                  style={{
                    padding: '0.75rem 1.25rem',
                    borderRadius: 'var(--radius-md)',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <span>cybercrime.gov.in</span>
                  <ExternalLink size={13} />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 8. DEFENCE & GOVERNMENT ACCESS (SEPARATE & DISCREET) ─────────── */}
        <section style={{
          padding: '4rem 1.5rem',
          maxWidth: '860px',
          margin: '0 auto',
          textAlign: 'center',
        }}>
          <div className="card" style={{
            padding: '2rem 2.5rem',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-default)',
            background: 'var(--bg-surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1.5rem',
            textAlign: 'left',
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <Building2 size={16} style={{ color: 'var(--color-accent)' }} />
                <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  Defence & Government Access
                </h3>
              </div>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: 0 }}>
                For authorized institutional users to review and manage cyber incidents.
              </p>
            </div>

            <Button
              onClick={() => navigate('/login')}
              variant="secondary"
              size="md"
              id="defence-official-login-btn"
            >
              <span>Official Login</span>
              <ArrowRight size={14} />
            </Button>
          </div>
        </section>
      </main>

      {/* ─── 9. HUMAN-FRIENDLY FOOTER ───────────────────────────────────────── */}
      <footer style={{
        padding: '2.5rem 2rem',
        borderTop: '1px solid var(--border-default)',
        background: 'var(--bg-surface)',
        fontSize: '0.8125rem',
        color: 'var(--text-muted)',
      }}>
        <div style={{
          maxWidth: '1080px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.5rem',
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <Shield size={16} style={{ color: 'var(--color-accent)' }} />
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                AI Enabled Cyber Incident & Safety Web Portal for Defence
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.75rem', maxWidth: '580px', lineHeight: 1.5 }}>
              Dedicated to citizen awareness and institutional cyber resilience. Not an official government portal. In emergency financial fraud, contact your bank and dial 1930 immediately.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <button
              type="button"
              onClick={() => setSeniorModalOpen(true)}
              className="btn btn-ghost btn-sm"
              style={{ padding: 0 }}
            >
              Senior Safety
            </button>
            <button
              type="button"
              onClick={() => setChildModalOpen(true)}
              className="btn btn-ghost btn-sm"
              style={{ padding: 0 }}
            >
              Child Safety
            </button>
            <Link to="/login" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>
              Institutional Login
            </Link>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <SeniorSafetyModal isOpen={seniorModalOpen} onClose={() => setSeniorModalOpen(false)} />
      <ChildSafetyModal isOpen={childModalOpen} onClose={() => setChildModalOpen(false)} />
    </div>
  );
}
