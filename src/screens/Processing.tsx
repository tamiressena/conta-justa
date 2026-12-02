// Tela 2 — Processamento (não desenhada no Figma; segue o visual da tela de captura)
import { Ambient, ReceiptPreview } from './Capture';
import { READER_IS_SIMULATED } from '../reader';

export function Processing({ photo, progress }: { photo?: string; progress: number }) {
  return (
    <div className="screen dark">
      <Ambient />
      <div className="screen-top" />
      <div className="capture-title">
        <span className="h-nav" style={{ color: '#fff' }}>Conta Justa</span>
      </div>
      <div className="processing" role="status" aria-live="polite">
        <div className="proc-photo">
          {photo ? <img src={photo} alt="Foto da nota" /> : <ReceiptPreview hints={false} style={{ inset: 0, boxShadow: 'none' }} />}
          <div className="scanline" />
        </div>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h1 className="h1" style={{ color: '#fff' }}>Analisando sua nota…</h1>
          <p className="sub" style={{ color: 'rgba(255,255,255,0.8)' }}>Identificando itens, quantidades e valores.</p>
        </div>
        <div className="progress" aria-label={`${Math.round(progress * 100)}%`}>
          <i style={{ width: `${progress * 100}%` }} />
        </div>
        {READER_IS_SIMULATED && <span className="pill-demo">Demonstração: leitura simulada</span>}
      </div>
    </div>
  );
}
