import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBars } from '@fortawesome/free-solid-svg-icons';
import type { AuthUser } from '../../hooks/useAuth';

const TERRA = '#C4622D';

interface Props {
  savedCount: number;
  user: AuthUser | null;
  onMenuOpen: () => void;
  onAuthOpen: () => void;
  onSignOut: () => void;
  // onPremiumOpen: () => void;
}
export const Header: React.FC<Props> = ({ savedCount, user, onMenuOpen, onAuthOpen, onSignOut }) => (
  // export const Header: React.FC<Props> = ({ savedCount, user, onMenuOpen, onAuthOpen, onSignOut, onPremiumOpen }) => (
  <header className="sticky top-0 z-30 flex items-center justify-between px-6 h-[60px] bg-[#FAFAF7]/90 backdrop-blur-md" style={{ borderBottom: '1px solid rgba(196,98,45,0.15)' }}>
    <div className="flex items-center gap-3">
      <button
        onClick={onMenuOpen}
        className="w-9 h-9 rounded-xl flex items-center justify-center text-[#8C8C7A] hover:text-[#C4622D] hover:bg-[#F3F3F0] transition-all"
      >
        <FontAwesomeIcon icon={faBars} className="text-[16px]" />
      </button>
      <div className="font-serif text-[22px] tracking-wider" style={{ color: TERRA }}>
        <span className="text-[#1A1A1A]">Tabemo </span> AI
      </div>
    </div>

    <div className="flex items-center gap-3">
      {savedCount > 0 && (
        <div className="flex items-center gap-1.5 text-[12px] text-[#8C8C7A]">
          <span style={{ color: TERRA }}>♥</span>
          {savedCount}件
        </div>
      )}
      {/* TODO: Stripe実装後に表示
      <button
        onClick={onPremiumOpen}
        className="px-4 py-1.5 rounded-xl text-[12px] transition-all hover:bg-[#F3F3F0]"
        style={{ border: `1px solid rgba(196,98,45,0.3)`, color: TERRA }}
      >
        👑 プレミアム
      </button>
      */}
      {user ? (
        <div className="flex items-center gap-2">
          <div className="text-[11px] text-[#8C8C7A] hidden md:block">{user.email}</div>
          <button
            onClick={onSignOut}
            className="px-3 py-1.5 rounded-xl text-[11px] text-[#8C8C7A] hover:text-[#C4622D] hover:bg-[#F3F3F0] transition-all"
            style={{ border: '1px solid rgba(140,140,122,0.3)' }}
          >
            ログアウト
          </button>
        </div>
      ) : (
        <button
          onClick={onAuthOpen}
          className="px-4 py-1.5 rounded-xl text-[12px] text-white hover:opacity-90 transition-all"
          style={{ background: TERRA }}
        >
          ログイン
        </button>
      )}
    </div>
  </header>
);