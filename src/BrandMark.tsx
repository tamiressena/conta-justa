// Símbolo do Conta Justa nas cores da marca (versão colorida, para fundos claros).
import { LOGO_HEADS, LOGO_PLATE, LOGO_SEGMENTS, LOGO_VIEWBOX } from './logoPaths';

const TONES = ['#3F37D9', '#5B50E8', '#8B5CF6'];

export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox={LOGO_VIEWBOX} width={size} height={size} aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
      {LOGO_SEGMENTS.map((d, i) => <path key={`s${i}`} d={d} fill={TONES[i]} />)}
      {LOGO_HEADS.map((d, i) => <path key={`h${i}`} d={d} fill={TONES[i]} />)}
      <path d={LOGO_PLATE} fill="#3F37D9" />
    </svg>
  );
}
