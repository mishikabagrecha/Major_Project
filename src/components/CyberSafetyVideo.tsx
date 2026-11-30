import { useState, useRef, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Maximize2,
  Minimize2,
  Shield,
  CheckCircle,
  AlertTriangle,
  Smartphone,
  Laptop,
  Sparkles,
  Award,
  type LucideIcon,
} from 'lucide-react';

interface SceneMarker {
  id: number;
  time: number;
  label: string;
  shortTitle: string;
  icon: LucideIcon;
  description: string;
}

const SCENES: SceneMarker[] = [
  {
    id: 1,
    time: 0,
    label: 'Scene 1 · Normal Indian Family',
    shortTitle: 'Family at Home',
    icon: Shield,
    description: 'A middle-class Indian father relaxes at home with his smartphone as his daughter studies nearby.',
  },
  {
    id: 2,
    time: 4.5,
    label: 'Scene 2 · Cyber Fraud Threat',
    shortTitle: 'KYC Phishing SMS',
    icon: Smartphone,
    description: 'Father receives an urgent fraudulent SMS threatening imminent bank KYC suspension with a malicious link.',
  },
  {
    id: 3,
    time: 9.0,
    label: 'Scene 3 · Timely Intervention',
    shortTitle: 'Portal Discovery',
    icon: Laptop,
    description: 'His daughter intercepts the action in time and launches the AI Enabled Cyber Incident Web Portal.',
  },
  {
    id: 4,
    time: 13.5,
    label: 'Scene 4 · Incident Reporting',
    shortTitle: 'Submitting Incident',
    icon: AlertTriangle,
    description: 'Logging into the CyberShield portal to submit the suspicious message, URL, and sender details safely.',
  },
  {
    id: 5,
    time: 18.0,
    label: 'Scene 5 · AI Copilot Analysis',
    shortTitle: 'AI-Assisted Triage',
    icon: Sparkles,
    description: 'Real-time NLP classification identifies Phishing & Credential Interception with 74.2% confidence.',
  },
  {
    id: 6,
    time: 22.5,
    label: 'Scene 6 · Resolution & Safety',
    shortTitle: 'Guided Relief',
    icon: CheckCircle,
    description: 'Following prioritized containment steps, verifying via official banking channels, and protecting savings.',
  },
  {
    id: 7,
    time: 27.0,
    label: 'Scene 7 · Defence Mission',
    shortTitle: 'Stay Cyber Aware',
    icon: Award,
    description: 'AI Enabled Cyber Incident & Safety Web Portal for Defence — Report. Analyze. Get Guidance.',
  },
];

export function CyberSafetyVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(31.5);
  const [activeScene, setActiveScene] = useState<SceneMarker>(SCENES[0]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [hasError, setHasError] = useState(false);

  // Time update sync
  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const cur = videoRef.current.currentTime;
    const dur = videoRef.current.duration || 31.5;
    setCurrentTime(cur);
    setDuration(dur);
    setProgress((cur / dur) * 100);

    // Determine current scene
    for (let i = SCENES.length - 1; i >= 0; i--) {
      if (cur >= SCENES[i].time - 0.2) {
        if (activeScene.id !== SCENES[i].id) {
          setActiveScene(SCENES[i]);
        }
        break;
      }
    }
  };

  // Toggle Play / Pause
  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  // Seek to specific timestamp
  const jumpToScene = (time: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = time;
    if (videoRef.current.paused) {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  // Replay from start
  const handleReplay = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = 0;
    videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
  };

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Keyboard shortcut & fullscreen listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div style={{
      maxWidth: '1080px',
      margin: '0 auto',
      width: '100%',
    }}>
      {/* Video Box */}
      <div
        ref={containerRef}
        onMouseEnter={() => setShowControls(true)}
        onMouseLeave={() => setShowControls(false)}
        style={{
          position: 'relative',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          border: '1px solid var(--border-default)',
          background: '#0B0D11',
          boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.4), 0 0 0 1px var(--border-subtle)',
          aspectRatio: '16 / 9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* HTML5 Native Video Tag */}
        <video
          ref={videoRef}
          src="/videos/cyber-safety-story.mp4"
          poster="/images/cyber-safety-poster.jpg"
          autoPlay
          muted={isMuted}
          playsInline
          loop
          preload="metadata"
          onTimeUpdate={handleTimeUpdate}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onError={() => setHasError(true)}
          onClick={togglePlay}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: hasError ? 'none' : 'block',
            cursor: 'pointer',
          }}
          aria-label="Cinematic cyber safety story video showing an Indian family reporting and resolving a bank KYC phishing incident via CyberShield AI portal"
        />

        {/* Fallback image if video fails to load */}
        {hasError && (
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <img
              src="/images/cyber-safety-poster.jpg"
              alt="CyberShield AI Cyber Safety Story"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(0,0,0,0.6)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.5rem',
              textAlign: 'center',
              gap: '0.75rem',
            }}>
              <Shield size={32} style={{ color: 'var(--color-accent)' }} />
              <div style={{ fontSize: '1rem', fontWeight: 600, color: '#FFFFFF' }}>
                AI Enabled Cyber Incident & Safety Web Portal for Defence
              </div>
              <p style={{ fontSize: '0.8125rem', color: '#CBD5E1', maxWidth: 480 }}>
                Video asset location: <code>public/videos/cyber-safety-story.mp4</code>.
              </p>
            </div>
          </div>
        )}

        {/* Live Scene Badge (Top Left) */}
        <div style={{
          position: 'absolute',
          top: '1rem',
          left: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.35rem 0.75rem',
          borderRadius: 'var(--radius-full)',
          background: 'rgba(16, 19, 24, 0.85)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          color: '#FFFFFF',
          fontSize: '0.75rem',
          fontWeight: 500,
          pointerEvents: 'none',
          zIndex: 10,
          transition: 'all 0.3s ease',
        }}>
          <span style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: isPlaying ? 'var(--color-success)' : 'var(--color-medium)',
            boxShadow: isPlaying ? '0 0 8px var(--color-success)' : 'none',
          }} />
          <span>{activeScene.label}</span>
        </div>

        {/* Defence Watermark (Top Right) */}
        <div style={{
          position: 'absolute',
          top: '1rem',
          right: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          padding: '0.3rem 0.65rem',
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(16, 19, 24, 0.85)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          color: '#E2E8F0',
          fontSize: '0.6875rem',
          fontFamily: 'var(--font-mono)',
          pointerEvents: 'none',
          zIndex: 10,
        }}>
          <Shield size={12} style={{ color: 'var(--color-accent)' }} />
          <span>CYBERSHIELD AI DEFENCE</span>
        </div>

        {/* Play/Pause Center Overlay on Pause */}
        {!isPlaying && !hasError && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label="Play video"
            style={{
              position: 'absolute',
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'rgba(36, 95, 199, 0.9)',
              border: '2px solid rgba(255, 255, 255, 0.9)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 15,
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
              transition: 'transform 0.15s ease',
            }}
          >
            <Play size={24} style={{ marginLeft: 3 }} />
          </button>
        )}

        {/* Bottom Control Bar */}
        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: '1.25rem 1rem 0.75rem',
          background: 'linear-gradient(to top, rgba(11, 13, 17, 0.95), rgba(11, 13, 17, 0.6) 60%, transparent)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
          opacity: showControls || !isPlaying ? 1 : 0,
          transition: 'opacity 0.25s ease',
          zIndex: 20,
        }}>
          {/* Progress Scrubber */}
          <div
            style={{
              width: '100%',
              height: 5,
              background: 'rgba(255, 255, 255, 0.2)',
              borderRadius: 3,
              cursor: 'pointer',
              position: 'relative',
            }}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const pct = (e.clientX - rect.left) / rect.width;
              if (videoRef.current) {
                videoRef.current.currentTime = pct * (videoRef.current.duration || 31.5);
              }
            }}
          >
            <div style={{
              width: `${progress}%`,
              height: '100%',
              background: 'var(--color-accent)',
              borderRadius: 3,
              position: 'relative',
            }} />
          </div>

          {/* Control Buttons & Timestamps */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#FFFFFF', fontSize: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={togglePlay}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#FFFFFF',
                  cursor: 'pointer',
                  padding: '0.2rem',
                  display: 'flex',
                  alignItems: 'center',
                }}
                aria-label={isPlaying ? 'Pause video' : 'Play video'}
              >
                {isPlaying ? <Pause size={16} /> : <Play size={16} />}
              </button>

              <button
                type="button"
                onClick={handleReplay}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#CBD5E1',
                  cursor: 'pointer',
                  padding: '0.2rem',
                  display: 'flex',
                  alignItems: 'center',
                }}
                aria-label="Replay video"
                title="Replay from beginning"
              >
                <RotateCcw size={15} />
              </button>

              <span style={{ fontFamily: 'var(--font-mono)', color: '#CBD5E1' }}>
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>

              <span style={{ color: 'rgba(255,255,255,0.3)' }}>|</span>

              <span style={{ color: '#E2E8F0', fontWeight: 500, fontSize: '0.75rem' }}>
                {activeScene.shortTitle}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={toggleFullscreen}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#FFFFFF',
                  cursor: 'pointer',
                  padding: '0.2rem',
                  display: 'flex',
                  alignItems: 'center',
                }}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              >
                {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Story Scene Chapter Timeline */}
      <div style={{
        marginTop: '1rem',
        padding: '0.875rem 1rem',
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '0.75rem',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{
              fontSize: '0.6875rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--text-muted)'
            }}>
              Story Chapters ({SCENES.length} Scenes)
            </span>
            <span style={{ color: 'var(--border-strong)' }}>·</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Click any chapter to jump to that moment
            </span>
          </div>
          <span style={{
            fontSize: '0.6875rem',
            fontFamily: 'var(--font-mono)',
            color: 'var(--color-accent)',
            fontWeight: 600,
          }}>
            Silent Cinematic Case Study
          </span>
        </div>

        {/* Chapter Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '0.5rem',
        }}>
          {SCENES.map((scene) => {
            const isActive = activeScene.id === scene.id;
            const Icon = scene.icon;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => jumpToScene(scene.time)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  padding: '0.5rem 0.625rem',
                  borderRadius: 'var(--radius-sm)',
                  background: isActive ? 'var(--color-accent-subtle)' : 'var(--bg-hover)',
                  border: `1px solid ${isActive ? 'var(--color-accent-border)' : 'var(--border-subtle)'}`,
                  color: isActive ? 'var(--color-accent)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
                title={scene.description}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.2rem' }}>
                  <Icon size={12} />
                  <span style={{ fontSize: '0.6875rem', fontWeight: 600 }}>
                    S{scene.id} · {formatTime(scene.time)}
                  </span>
                </div>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  width: '100%',
                }}>
                  {scene.shortTitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Scene Summary Banner */}
        <div style={{
          marginTop: '0.75rem',
          padding: '0.625rem 0.875rem',
          background: 'var(--bg-base)',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.625rem',
          fontSize: '0.8125rem',
          color: 'var(--text-secondary)',
        }}>
          <Shield size={14} style={{ color: 'var(--color-accent)', flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)', marginRight: '0.35rem' }}>
              {activeScene.label}:
            </span>
            <span>{activeScene.description}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CyberSafetyVideo;
