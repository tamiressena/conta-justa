// Símbolo do Conta Justa nas cores da marca (versão colorida, para fundos claros).
import { LOGO_HEADS, LOGO_PLATE, LOGO_SEGMENTS, LOGO_VIEWBOX } from './logoPaths';

const TONES = ['#3F37D9', '#5B50E8', '#8B5CF6']; // cores do logo oficial (o app usa a versão mono)

/** `mono`: uma cor só (ex.: branco sobre fundo escuro, como a versão mono-white do logo). */
export function BrandMark({ size = 28, mono }: { size?: number; mono?: string }) {
  return (
    <svg viewBox={LOGO_VIEWBOX} width={size} height={size} aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
      {LOGO_SEGMENTS.map((d, i) => <path key={`s${i}`} d={d} fill={mono ?? TONES[i]} />)}
      {LOGO_HEADS.map((d, i) => <path key={`h${i}`} d={d} fill={mono ?? TONES[i]} />)}
      <path d={LOGO_PLATE} fill={mono ?? '#3F37D9'} />
    </svg>
  );
}
