// Splash de abertura: o logo se monta (prato, corpos girando, cabeças) e depois
// o prato vira uma janela que se abre e "atravessa" a roda até a tela inicial.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LOGO_CENTER, LOGO_HEADS, LOGO_PLATE, LOGO_SEGMENTS, LOGO_SIZE, LOGO_VIEWBOX } from '../logoPaths';

const LOGO_PX = 148; // tamanho do símbolo na splash
const HOLE_R = 28; // raio da janela: maior que o prato (16), com folga antes do anel (46)
const HOLE_PX = (HOLE_R * 2 * LOGO_PX) / LOGO_SIZE;
const BUILD_MS = 1250; // montagem do logo + pausa curta
const EXIT_MS = 850; // abertura + mergulho na tela inicial

export function Splash({ onExit, onDone }: { onExit: () => void; onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Cada corpo gira em volta do centro da roda, não do próprio centro.
  useLayoutEffect(() => {
    svg.current?.querySelectorAll<SVGPathElement>('.cj-seg').forEach((el) => {
      const b = el.getBBox();
      el.style.transformOrigin = `${LOGO_CENTER.x - b.x}px ${LOGO_CENTER.y - b.y}px`;
    });
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setLeaving(true), reduce ? 600 : BUILD_MS);
    return () => clearTimeout(t);
  }, [reduce]);

  useEffect(() => {
    if (!leaving) return;
    onExit();
    const t = setTimeout(onDone, reduce ? 320 : EXIT_MS);
    return () => clearTimeout(t);
  }, [leaving]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className={`splash${leaving ? ' exit' : ''}`}
      style={{ '--logo': `${LOGO_PX}px`, '--hole': `${HOLE_PX}px` } as React.CSSProperties}
      onClick={() => setLeaving(true)}
      role="img"
      aria-label="Conta Justa"
    >
      <div className="splash-zoom">
        <div className="splash-hole" />
        <div className="splash-glow" />
        <svg ref={svg} className="splash-logo" viewBox={LOGO_VIEWBOX} width={LOGO_PX} height={LOGO_PX} aria-hidden="true">
          {LOGO_SEGMENTS.map((d, i) => <path key={`s${i}`} className={`cj-seg cj-s${i}`} d={d} />)}
          {LOGO_HEADS.map((d, i) => <path key={`h${i}`} className={`cj-head cj-h${i}`} d={d} />)}
          <path className="cj-plate" d={LOGO_PLATE} />
        </svg>
      </div>
    </div>
  );
}
