import { useState } from 'react';
import {
  X,
  Shield,
  Gamepad2,
  MessageCircle,
  EyeOff,
  AlertTriangle,
  HelpCircle,
  CheckCircle2,
  HeartHandshake
} from 'lucide-react';
import { Button } from '@/components/ui';

interface ChildSafetyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ChildSafetyModal({ isOpen, onClose }: ChildSafetyModalProps) {
  const [tab, setTab] = useState<'guidance' | 'quiz'>('guidance');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showScore, setShowScore] = useState(false);

  if (!isOpen) return null;

  const quizQuestions = [
    {
      q: 'A friend in an online game offers you free gaming skins or gems if you share your password. What should you do?',
      options: [
        'Share your password quickly before the offer expires.',
        'Never share your password with anyone, not even friends in games.',
        'Give them your mother or father’s email address instead.',
      ],
      correct: 1,
      explanation: 'Passkeys and passwords must never be shared. Free gems offers are often traps to steal your account.',
    },
    {
      q: 'Someone you only know from the internet sends you mean messages and asks you to keep it a secret. What is the best step?',
      options: [
        'Keep the secret so nobody gets mad.',
        'Send mean messages back to them.',
        'Tell a parent, teacher, or trusted adult immediately and take a screenshot.',
      ],
      correct: 2,
      explanation: 'Never keep online harassment secret. Telling a trusted adult keeps you safe and helps stop cyberbullying.',
    },
    {
      q: 'You receive a notification saying you won a new iPhone in an online lucky draw. What should you do?',
      options: [
        'Click the link and enter your address and phone number.',
        'Do not click. It is a fake prize scam designed to collect private information.',
        'Forward it to all your school friends.',
      ],
      correct: 1,
      explanation: 'Fake prize draws and lottery links are common online scams. Genuine giveaways never ask for sensitive data.',
    },
  ];

  const handleSelectOption = (qIdx: number, oIdx: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }));
  };

  const calculateScore = () => {
    let score = 0;
    quizQuestions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correct) score++;
    });
    return score;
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
          padding: '1.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-accent)', marginBottom: '0.35rem' }}>
              <Shield size={16} />
              <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Safe Digital Childhood & Family Protection
              </span>
            </div>
            <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              Children & Parents Cyber Safety
            </h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Learn to recognize online hazards, protect personal privacy, and find help without fear.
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

        {/* Tab switch */}
        <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border-default)', paddingBottom: '0.5rem' }}>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'guidance' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('guidance')}
          >
            Safety Rules & Parent Checklist
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'quiz' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('quiz')}
          >
            Interactive Kids Quiz (3 Questions)
          </button>
        </div>

        {/* Guidance Tab */}
        {tab === 'guidance' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
              <div style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-base)',
                border: '1px solid var(--border-default)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-accent)', marginBottom: '0.35rem' }}>
                  <Gamepad2 size={16} />
                  <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>Safe Gaming</span>
                </div>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                  Never click unofficial links promising free gaming currency, cheats, or mods. They can install malware or take over accounts.
                </p>
              </div>

              <div style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-base)',
                border: '1px solid var(--border-default)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-accent)', marginBottom: '0.35rem' }}>
                  <EyeOff size={16} />
                  <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>Privacy First</span>
                </div>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                  Keep school names, home addresses, phone numbers, and daily routines private from social media profiles and gaming chats.
                </p>
              </div>

              <div style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-base)',
                border: '1px solid var(--border-default)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-critical-text)', marginBottom: '0.35rem' }}>
                  <MessageCircle size={16} />
                  <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>Cyberbullying</span>
                </div>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                  If anyone makes you uncomfortable or threatens you online, take a screenshot for evidence, block them, and talk to an adult immediately.
                </p>
              </div>

              <div style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-base)',
                border: '1px solid var(--border-default)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-success-text)', marginBottom: '0.35rem' }}>
                  <HeartHandshake size={16} />
                  <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>Parent Support</span>
                </div>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                  Parents: reassure your child they will not lose device privileges for speaking up about uncomfortable or fraudulent encounters.
                </p>
              </div>
            </div>

            {/* Helpline Box */}
            <div style={{
              padding: '0.875rem 1rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-accent-subtle)',
              border: '1px solid var(--color-accent-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              fontSize: '0.8125rem',
            }}>
              <div>
                <span style={{ fontWeight: 600, color: 'var(--color-accent)' }}>Childline India: 1098</span>
                <span style={{ color: 'var(--text-secondary)', marginLeft: '0.5rem' }}>
                  24/7 free emergency phone service for children in need of protection.
                </span>
              </div>
              <a
                href="tel:1098"
                className="btn btn-secondary btn-sm"
                style={{ textDecoration: 'none', whiteSpace: 'nowrap' }}
              >
                Call 1098
              </a>
            </div>
          </div>
        )}

        {/* Quiz Tab */}
        {tab === 'quiz' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {quizQuestions.map((question, qIdx) => {
              const selected = selectedAnswers[qIdx];
              return (
                <div
                  key={qIdx}
                  style={{
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-base)',
                    border: '1px solid var(--border-default)',
                  }}
                >
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                    Q{qIdx + 1}. {question.q}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                    {question.options.map((opt, oIdx) => {
                      const isChosen = selected === oIdx;
                      const isCorrect = showScore && oIdx === question.correct;
                      const isWrong = showScore && isChosen && oIdx !== question.correct;

                      let bg = 'var(--bg-hover)';
                      let border = 'var(--border-subtle)';
                      let textColor = 'var(--text-secondary)';

                      if (isCorrect) {
                        bg = 'var(--color-success-bg)';
                        border = 'var(--color-success-border)';
                        textColor = 'var(--color-success-text)';
                      } else if (isWrong) {
                        bg = 'var(--color-critical-bg)';
                        border = 'var(--color-critical-border)';
                        textColor = 'var(--color-critical-text)';
                      } else if (isChosen) {
                        bg = 'var(--color-accent-subtle)';
                        border = 'var(--color-accent-border)';
                        textColor = 'var(--color-accent)';
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => handleSelectOption(qIdx, oIdx)}
                          style={{
                            padding: '0.5rem 0.75rem',
                            borderRadius: 'var(--radius-sm)',
                            background: bg,
                            border: `1px solid ${border}`,
                            color: textColor,
                            textAlign: 'left',
                            fontSize: '0.8125rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <span>{opt}</span>
                          {isCorrect && <CheckCircle2 size={14} />}
                        </button>
                      );
                    })}
                  </div>
                  {showScore && (
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', lineHeight: 1.4 }}>
                      💡 {question.explanation}
                    </div>
                  )}
                </div>
              );
            })}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              {!showScore ? (
                <Button
                  onClick={() => setShowScore(true)}
                  disabled={Object.keys(selectedAnswers).length < quizQuestions.length}
                  id="check-quiz-score-btn"
                >
                  Check Answers
                </Button>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', width: '100%', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-accent)' }}>
                    Your Score: {calculateScore()} / {quizQuestions.length} Correct!
                  </span>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSelectedAnswers({});
                      setShowScore(false);
                    }}
                  >
                    Try Again
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ChildSafetyModal;
