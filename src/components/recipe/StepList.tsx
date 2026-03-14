import React from 'react';
import type { RecipeStep, StepAdjustment } from '../../types';

const TERRA = '#C4622D';

interface Props {
  steps: RecipeStep[];
  adjustments: Record<string, StepAdjustment>;
  onAdjustStep: (stepId: string, type: 'detail' | 'simple') => void;
}

export const StepList: React.FC<Props> = ({ steps, adjustments, onAdjustStep }) => (
  <div>
    <div className="text-[11px] text-[#8C8C7A] tracking-widest uppercase mb-5">
      調理手順
    </div>

    <div className="flex flex-col">
      {steps.map((step, index) => {
        const adj = adjustments[step.id];
        const isLast = index === steps.length - 1;
        return (
          <div key={step.id} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[12px] font-mono font-bold flex-shrink-0"
                style={{ background: TERRA }}
              >
                {step.number}
              </div>
              {!isLast && (
                <div className="w-[1px] flex-1 my-1" style={{ background: 'rgba(196,98,45,0.2)' }} />
              )}
            </div>

            <div className={`flex-1 flex flex-col gap-1.5 ${isLast ? 'pb-0' : 'pb-6'}`}>
              <div className="flex items-center justify-between gap-2 mt-1">
                <div className="text-[15px] font-medium text-[#1A1A1A]">{step.title}</div>
                <div
                  className="text-[11px] px-2.5 py-1 rounded-lg whitespace-nowrap text-[#8C8C7A]"
                  style={{ border: '1px solid rgba(140,140,122,0.3)' }}
                >
                  {step.durationMinutes} min
                </div>
              </div>

              <p className="text-[14px] text-[#8C8C7A] leading-relaxed">{step.description}</p>

              {step.tips && (
                <div
                  className="flex gap-1.5 text-[12px] text-[#8C8C7A] rounded-lg px-3 py-2 leading-relaxed"
                  style={{ background: 'rgba(196,98,45,0.05)' }}
                >
                  <span>💡</span>
                  {step.tips}
                </div>
              )}

              {adj && (
                <div
                  className="rounded-xl p-3.5 text-[13px] leading-relaxed mt-1 animate-fade-up"
                  style={{
                    background: adj.type === 'detail' ? 'rgba(122,176,232,0.08)' : 'rgba(196,98,45,0.05)',
                    border: adj.type === 'detail' ? '1px solid rgba(122,176,232,0.3)' : '1px solid rgba(196,98,45,0.2)',
                  }}
                >
                  {adj.loading ? (
                    <div className="flex items-center gap-2 text-[#8C8C7A] text-[12px]">
                      <span className="w-3 h-3 border-2 border-[#8C8C7A]/20 border-t-[#8C8C7A] rounded-full animate-spin" />
                      AIが調整中…
                    </div>
                  ) : (
                    <>
                      <div className="text-[11px] text-[#8C8C7A] mb-1.5">
                        {adj.type === 'detail' ? '📖 詳しく' : '⚡ 簡単に'}
                      </div>
                      <p className="text-[#1A1A1A]/85">{adj.content}</p>
                    </>
                  )}
                </div>
              )}

              <div className="flex gap-2 mt-1">
                {[
                  { type: 'detail' as const, label: '📖 もっと詳しく' },
                  { type: 'simple' as const, label: '⚡ 簡単にする' },
                ].map(({ type, label }) => (
                  <button
                    key={type}
                    onClick={() => onAdjustStep(step.id, type)}
                    disabled={adj?.loading}
                    className="px-3 py-1 rounded-lg text-[12px] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    style={adj?.type === type && !adj.loading ? {
                      border: `1px solid ${TERRA}`,
                      color: TERRA,
                      background: 'rgba(196,98,45,0.08)',
                    } : {
                      border: '1px solid rgba(140,140,122,0.3)',
                      color: '#8C8C7A',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  </div>
);