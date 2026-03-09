import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBars } from '@fortawesome/free-solid-svg-icons';
import type { AuthUser } from '../../hooks/useAuth';

interface Props {
  savedCount: number;
  user: AuthUser | null;
  onMenuOpen: () => void;
  onAuthOpen: () => void;
  onSignOut: () => void;
  onPremiumOpen: () => void;
}

export const Header: React.FC<Props> = ({ savedCount, user, onMenuOpen, onAuthOpen, onSignOut, onPremiumOpen }) => (
  <header className="sticky top-0 z-30 flex items-center justify-between px-6 h-[60px] bg-[#fdf8f3]/90 backdrop-blur-md border-b border-[#e8c4a0]/40">
    <div className="flex items-center gap-3">
      <button
        onClick={onMenuOpen}
        className="w-9 h-9 rounded-xl flex items-center justify-center text-[#8a6a50]/70 hover:text-[#d4845a] hover:bg-[#f4e8dc] transition-all"
      >
        <FontAwesomeIcon icon={faBars} className="text-[16px]" />
      </button>
      <div className="font-serif text-[22px] tracking-wider text-[#d4845a]">
        AI<span className="text-[#2d2016]">タベモ</span>
      </div>
    </div>

    <div className="flex items-center gap-3">
      {savedCount > 0 && (
        <div className="flex items-center gap-1.5 text-[12px] font-mono text-[#8a6a50]/60">
          <span className="text-[#d4845a]">♥</span>
          {savedCount}件
        </div>
      )}
      <button
        onClick={onPremiumOpen}
        className="px-4 py-1.5 rounded-xl text-[12px] font-mono border border-[#e8c4a0]/60 text-[#d4845a] hover:bg-[#f4e8dc] transition-all"
      >
        👑 プレミアム
      </button>
      {user ? (
        <div className="flex items-center gap-2">
          <div className="text-[11px] font-mono text-[#8a6a50]/60 hidden md:block">{user.email}</div>
          <button
            onClick={onSignOut}
            className="px-3 py-1.5 rounded-xl text-[11px] font-mono text-[#8a6a50]/60 hover:text-[#d4845a] hover:bg-[#f4e8dc] transition-all border border-[#e8c4a0]/40"
          >
            ログアウト
          </button>
        </div>
      ) : (
        <button
          onClick={onAuthOpen}
          className="px-4 py-1.5 rounded-xl text-[12px] font-mono bg-gradient-to-br from-[#f4a56a] to-[#d4845a] text-white hover:opacity-90 transition-all shadow-sm"
        >
          ログイン
        </button>
      )}
    </div>
  </header>
);