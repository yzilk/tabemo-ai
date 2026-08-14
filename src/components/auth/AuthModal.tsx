import React, { useState } from 'react';

const TERRA = '#C4622D';

type Mode = 'signin' | 'signup' | 'confirm';

interface Props {
  onClose: () => void;
  onSignIn: (email: string, password: string) => Promise<string>;
  onSignUp: (email: string, password: string) => Promise<void>;
  onConfirm: (email: string, code: string) => Promise<void>;
}

function validateEmail(email: string): string | null {
  if (!email) return 'メールアドレスを入力してください';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'メールアドレスの形式が正しくありません';
  return null;
}

function validatePassword(password: string): string | null {
  if (!password) return 'パスワードを入力してください';
  if (password.length < 8) return 'パスワードは8文字以上で入力してください';
  if (!/\d/.test(password)) return 'パスワードに数字を含めてください';
  return null;
}

function validateCode(code: string): string | null {
  if (!code) return '確認コードを入力してください';
  if (!/^\d{6}$/.test(code)) return '確認コードは6桁の数字です';
  return null;
}

export const AuthModal: React.FC<Props> = ({ onClose, onSignIn, onSignUp, onConfirm }) => {
  const [mode, setMode] = useState<Mode>(() =>
    sessionStorage.getItem('tabemo-pending-email') ? 'confirm' : 'signin'
  );
  const [email, setEmail] = useState(() => sessionStorage.getItem('tabemo-pending-email') ?? '');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    // クライアントサイドバリデーション
    if (mode !== 'confirm') {
      const emailErr = validateEmail(email);
      if (emailErr) { setError(emailErr); return; }
      const passErr = validatePassword(password);
      if (passErr) { setError(passErr); return; }
    } else {
      const codeErr = validateCode(code);
      if (codeErr) { setError(codeErr); return; }
    }

    setLoading(true);
    setError('');
    try {
      if (mode === 'signin') {
        await onSignIn(email, password);
        onClose();
      } else if (mode === 'signup') {
        await onSignUp(email, password);
        sessionStorage.setItem('tabemo-pending-email', email);
        setMode('confirm');
      } else {
        await onConfirm(email, code);
        sessionStorage.removeItem('tabemo-pending-email');
        await onSignIn(email, password);
        onClose();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'エラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div 
  className="fixed inset-0 z-50" 
  style={{ background: 'rgba(0,0,0,0.6)' }}
  onClick={onClose} 
/>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-6 pointer-events-none">
        <div
          className="w-full max-w-[360px] bg-[#FAFAF7] rounded-2xl shadow-xl p-8 pointer-events-auto"
          style={{ border: '1px solid rgba(196,98,45,0.2)' }}
        >
          <div className="text-center mb-6">
            <div className="font-serif text-[22px] mb-1" style={{ color: TERRA }}>
              <span className="text-[#1A1A1A]">Tabemo </span>AI
            </div>
            <div className="text-[13px] text-[#8C8C7A]">
              {mode === 'signin' && 'サインイン'}
              {mode === 'signup' && 'アカウント作成'}
              {mode === 'confirm' && 'メール確認'}
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-[12px] text-red-500">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-3">
            {mode !== 'confirm' && (
              <>
                <input
                  type="email"
                  placeholder="メールアドレス"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="px-4 py-3 rounded-xl bg-[#F3F3F0] text-[13px] text-[#1A1A1A] outline-none transition-colors"
                  style={{ border: '1px solid transparent' }}
                  onFocus={e => e.currentTarget.style.border = `1px solid ${TERRA}`}
                  onBlur={e => e.currentTarget.style.border = '1px solid transparent'}
                />
                <input
                  type="password"
                  placeholder="パスワード（8文字以上・数字を含む）"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="px-4 py-3 rounded-xl bg-[#F3F3F0] text-[13px] text-[#1A1A1A] outline-none transition-colors"
                  style={{ border: '1px solid transparent' }}
                  onFocus={e => e.currentTarget.style.border = `1px solid ${TERRA}`}
                  onBlur={e => e.currentTarget.style.border = '1px solid transparent'}
                />
              </>
            )}

            {mode === 'confirm' && (
              <input
                type="text"
                placeholder="確認コード（メールを確認してください）"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="px-4 py-3 rounded-xl bg-[#F3F3F0] text-[13px] text-[#1A1A1A] outline-none"
                style={{ border: '1px solid transparent' }}
                onFocus={e => e.currentTarget.style.border = `1px solid ${TERRA}`}
                onBlur={e => e.currentTarget.style.border = '1px solid transparent'}
              />
            )}

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="py-3 rounded-xl text-white font-serif text-[15px] tracking-wider hover:opacity-90 transition-all disabled:opacity-60"
              style={{ background: TERRA }}
            >
              {loading ? '処理中…' : mode === 'signin' ? 'サインイン' : mode === 'signup' ? 'アカウント作成' : '確認'}
            </button>
          </div>

          <div className="mt-4 text-center">
            {mode === 'signin' && (
              <button onClick={() => setMode('signup')} className="text-[12px] hover:underline" style={{ color: TERRA }}>
                アカウントをお持ちでない方はこちら
              </button>
            )}
            {mode === 'signup' && (
              <button onClick={() => setMode('signin')} className="text-[12px] hover:underline" style={{ color: TERRA }}>
                すでにアカウントをお持ちの方はこちら
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
};