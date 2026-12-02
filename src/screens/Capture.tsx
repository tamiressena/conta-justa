// Tela 1 — Captura da nota (Figma "01 Captura")
import React, { useEffect, useRef, useState } from 'react';
import { AlertFilled, Check, ImageIcon, KeyIcon, Refresh, X } from '../icons';

const LINES: Array<[number, number]> = [
  [120, 40], [90, 30], [150, 34], [110, 30], [130, 36], [80, 28], [120, 40], [90, 30], [150, 34], [110, 30],
  [130, 36], [80, 28], [120, 40], [90, 30], [150, 34], [110, 30], [130, 36], [80, 28], [130, 36], [80, 28],
];

export function Ambient() {
  return (
    <>
      <div className="ambient" style={{ left: -60, top: 120, width: 220, height: 220, background: '#b0703f' }} />
      <div className="ambient" style={{ left: 250, top: 60, width: 180, height: 180, background: '#9a8f98' }} />
      <div className="ambient" style={{ left: 200, top: 520, width: 260, height: 260, background: '#5b50e8' }} />
      <div className="ambient" style={{ left: -80, top: 600, width: 200, height: 200, background: '#3a3040' }} />
    </>
  );
}

export function ReceiptPreview({ hints = true, style }: { hints?: boolean; style?: React.CSSProperties }) {
  return (
    <div className="receipt-preview" aria-hidden="true" style={style}>
      <div className="dash" />
      <div className="rlines">
        {LINES.map(([a, b], i) => (
          <div className="rline" key={i}>
            <i style={{ width: a }} />
            <i style={{ width: b }} />
          </div>
        ))}
      </div>
      {hints && <div className="dash" />}
      {hints && <div className="hints">
        {[
          { label: 'Alinhado', icon: <Check size={13} color="#22a045" stroke={3} />, rot: 0 },
          { label: 'Inclinado', icon: <AlertFilled size={13} />, rot: 0 },
          { label: 'Muito perto', icon: <X size={13} color="#d92d20" stroke={3} />, rot: 0 },
        ].map((h) => (
          <div className="hint" key={h.label}>
            <div className="thumb"><i style={{ width: 44 }} /><i style={{ width: 34 }} /><i style={{ width: 40 }} /></div>
            <div className="lbl">{h.icon}{h.label}</div>
          </div>
        ))}
      </div>}
    </div>
  );
}

export function Capture({ onPhoto, onDemo, onKey, aiOn }: { onPhoto: (dataUrl: string) => void; onDemo: () => void; onKey: () => void; aiOn: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const camInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  // starting: pedindo a câmera | live: câmera ao vivo no app | blocked: permissão negada | unsupported: navegador/endereço sem acesso
  const [cam, setCam] = useState<'starting' | 'live' | 'blocked' | 'unsupported'>('starting');
  const [attempt, setAttempt] = useState(0);
  const [flash, setFlash] = useState(false);

  // Abre a câmera ao vivo dentro do app. Só se ela for bloqueada usamos a câmera do sistema.
  useEffect(() => {
    let active = true;
    let s: MediaStream | null = null;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCam('unsupported');
      return;
    }
    setCam('starting');
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then((st) => {
        if (!active) return st.getTracks().forEach((t) => t.stop());
        s = st;
        setStream(st);
        setCam('live');
      })
      .catch((e: DOMException) => {
        if (!active) return;
        setStream(null);
        setCam(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'blocked' : 'unsupported');
      });
    return () => {
      active = false;
      s?.getTracks().forEach((t) => t.stop());
    };
  }, [facing, attempt]);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});
    }
  }, [stream]);

  const readFile = (f?: File) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => onPhoto(String(r.result));
    r.readAsDataURL(f);
  };

  /** Tira a foto do próprio vídeo da câmera, sem abrir o app de câmera do celular. */
  const shoot = async () => {
    if (cam === 'starting') return;
    if (cam !== 'live') return camInput.current?.click(); // alternativa quando a câmera ao vivo está bloqueada
    const v = videoRef.current;
    if (!v) return;
    if (!v.videoWidth) {
      await new Promise<void>((res) => {
        const done = () => res();
        v.addEventListener('loadeddata', done, { once: true });
        setTimeout(done, 1500);
      });
      if (!v.videoWidth) return;
    }
    setFlash(true);
    setTimeout(() => setFlash(false), 180);
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d')!.drawImage(v, 0, 0);
    onPhoto(c.toDataURL('image/jpeg', 0.9));
  };

  return (
    <div className="screen dark capture">
      {stream ? <video ref={videoRef} className="cam-feed" autoPlay playsInline muted aria-label="Imagem da câmera" /> : <Ambient />}
      {flash && <div className="cam-flash" />}
      <div className="cam-scrim top" />
      <div className="cam-scrim bottom" />
      <div className="screen-top" />
      <div className="capture-title">
        <span className="h-nav" style={{ color: '#fff' }}>Conta Justa</span>
        <button className={`ai-chip ${aiOn ? 'on' : ''}`} onClick={onKey} aria-label={aiOn ? 'Leitura inteligente ativa. Alterar chave da Gemini' : 'Ativar leitura inteligente'}>
          <KeyIcon size={14} color="#fff" /> {aiOn ? 'IA ativa' : 'Ativar IA'}
        </button>
      </div>
      <div className="capture-body">
        {cam !== 'live' && (
          <div className="cam-off">
            {cam === 'starting' && <p>Abrindo a câmera…</p>}
            {cam === 'blocked' && (
              <>
                <p>Permita o acesso à câmera para fotografar a nota direto no app.</p>
                <button className="btn btn-ghost" style={{ height: 44, fontSize: 15 }} onClick={() => setAttempt((n) => n + 1)}>Permitir câmera</button>
                <p className="cam-off-small">Se o aviso não aparecer, libere a câmera nas configurações do navegador para este site.</p>
              </>
            )}
            {cam === 'unsupported' && <p>A câmera ao vivo não está disponível aqui. Toque no botão abaixo para fotografar a nota.</p>}
          </div>
        )}
        <div className="capture-bottom">
          <div className="capture-copy">
            <h1 className="h1">Escaneie sua nota</h1>
            <p className="sub">Enquadre a nota inteira e tire a foto.</p>
          </div>
          <div className="cam-actions">
            <button className="cam-round" aria-label="Escolher foto da galeria" onClick={() => galleryInput.current?.click()}>
              <ImageIcon size={22} />
            </button>
            <button className="shutter" aria-label="Tirar foto da nota" disabled={cam === 'starting'} onClick={shoot}>
              <span />
            </button>
            <button
              className="cam-round"
              aria-label="Trocar câmera"
              disabled={cam !== 'live'}
              style={{ visibility: cam === 'live' ? 'visible' : 'hidden' }}
              onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))}
            >
              <Refresh size={24} />
            </button>
          </div>
          <button className="demo-link" onClick={onDemo}>Testar com uma nota de exemplo</button>
        </div>
      </div>
      <input ref={camInput} type="file" accept="image/*" capture="environment" hidden onChange={(e) => readFile(e.target.files?.[0])} />
      <input ref={galleryInput} type="file" accept="image/*" hidden onChange={(e) => readFile(e.target.files?.[0])} />
    </div>
  );
}
