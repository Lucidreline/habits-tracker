import type { ReactNode } from 'react';
import { IconChevronL } from './Icons';

interface Props {
  title: string;
  large?: boolean;
  back?: () => void;
  actions?: ReactNode;
}

export function PageHeader({ title, large, back, actions }: Props) {
  return (
    <div style={{
      position: 'sticky', top: 0, zIndex: 30,
      background: 'color-mix(in oklab, var(--bg) 92%, transparent)',
      backdropFilter: 'blur(18px) saturate(140%)',
      WebkitBackdropFilter: 'blur(18px) saturate(140%)',
      borderBottom: '1px solid var(--hairline)',
      paddingTop: 'env(safe-area-inset-top)',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '8px 16px', minHeight: 44,
      }}>
        {back && (
          <button onClick={back} style={{
            width: 36, height: 36, borderRadius: 10, marginLeft: -8,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--fg-2)',
          }}>
            <IconChevronL size={20} />
          </button>
        )}
        {!large && <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: -0.2, flex: 1 }}>{title}</div>}
        {large && <div style={{ flex: 1 }} />}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>{actions}</div>
      </div>
      {large && (
        <div style={{ padding: '0 20px 14px' }}>
          <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.6 }}>{title}</div>
        </div>
      )}
    </div>
  );
}
