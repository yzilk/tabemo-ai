import React, { useState } from 'react';

type Mode = 'signin' | 'signup' | 'confirm';

interface Props {
  onClose: () => void;
  onSignIn: (email: string, password: string) => Promise<string>;
  onSignUp: (email: string, password: string) => Promise<void>;
  onConfirm: (email: string, code: string) => Promise<void>;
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
    } catch (e: any) {
      setError(e.message ?? 'エラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-6 pointer-events-none">
        <div className="w-full max-w-[360px] bg-[#fff9f4] rounded-2xl shadow-xl border border-[#e8c4a0]/40 p-8 pointer-events-auto">

          <div className="text-center mb-6">
            <div className="font-serif text-[22px] text-[#d4845a] mb-1">
              AI<span className="text-[#2d2016]">タベモ</span>
            </div>
            <div className="text-[13px] font-mono text-[#8a6a50]/70">
              {mode === 'signin' && 'サインイン'}
              {mode === 'signup' && 'アカウント作成'}
              {mode === 'confirm' && 'メール確認'}
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-[#fde8e8] border border-[#e07070]/30 text-[12px] font-mono text-[#e07070]">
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
                  className="px-4 py-3 rounded-xl border border-[#e8c4a0]/60 bg-white font-mono text-[13px] text-[#2d2016] outline-none focus:border-[#d4845a] transition-colors"
                />
                <input
                  type="password"
                  placeholder="パスワード（8文字以上・数字を含む）"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="px-4 py-3 rounded-xl border border-[#e8c4a0]/60 bg-white font-mono text-[13px] text-[#2d2016] outline-none focus:border-[#d4845a] transition-colors"
                />
              </>
            )}

            {mode === 'confirm' && (
              <input
                type="text"
                placeholder="確認コード（メールを確認してください）"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="px-4 py-3 rounded-xl border border-[#e8c4a0]/60 bg-white font-mono text-[13px] text-[#2d2016] outline-none focus:border-[#d4845a] transition-colors"
              />
            )}

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="py-3 rounded-xl bg-gradient-to-br from-[#f4a56a] to-[#d4845a] text-white font-serif text-[15px] tracking-wider shadow-sm hover:opacity-90 transition-all disabled:opacity-60"
            >
              {loading ? '処理中…' : mode === 'signin' ? 'サインイン' : mode === 'signup' ? 'アカウント作成' : '確認'}
            </button>
          </div>

          <div className="mt-4 text-center">
            {mode === 'signin' && (
              <button onClick={() => setMode('signup')} className="text-[12px] font-mono text-[#d4845a] hover:underline">
                アカウントをお持ちでない方はこちら
              </button>
            )}
            {mode === 'signup' && (
              <button onClick={() => setMode('signin')} className="text-[12px] font-mono text-[#d4845a] hover:underline">
                すでにアカウントをお持ちの方はこちら
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
};