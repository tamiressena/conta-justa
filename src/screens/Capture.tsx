// Tela 1 — Captura da nota (Figma "01 Captura")
import React, { useEffect, useRef, useState } from 'react';
import { AlertFilled, Check, ImageIcon, Refresh, X } from '../icons';
import { BrandMark } from '../BrandMark';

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

export function Capture({ onPhoto }: { onPhoto: (dataUrl: string) => void }) {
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
    openCamera(facing)
      .then((st) => {
        if (!active) return st.getTracks().forEach((t) => t.stop());
        s = st;
        keepFocused(st.getVideoTracks()[0]);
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
    // Melhor caminho: foto de verdade da câmera (resolução total e foco automático), onde o navegador permite.
    const photo = await takeFullPhoto(stream?.getVideoTracks()[0]);
    if (photo) return onPhoto(photo);
    // Alternativa: copia o quadro atual do vídeo, já na resolução máxima pedida à câmera.
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d')!.drawImage(v, 0, 0);
    onPhoto(c.toDataURL('image/jpeg', 0.95));
  };

  return (
    <div
      className="screen dark capture"
      onClick={(e) => {
        // Toque em qualquer parte da imagem (fora dos botões) para focar ali.
        if (stream && videoRef.current && !(e.target as HTMLElement).closest('button')) focusAt(stream.getVideoTracks()[0], videoRef.current, e.clientX, e.clientY);
      }}
    >
      {stream ? <video ref={videoRef} className="cam-feed" autoPlay playsInline muted aria-label="Imagem da câmera" /> : <Ambient />}
      {flash && <div className="cam-flash" />}
      <div className="cam-scrim bottom" />
      <div className="screen-top" />
      <div className="capture-title">
        <div className="brand-chip">
          <BrandMark size={26} />
          <span className="h-nav">Conta Justa</span>
        </div>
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
        </div>
      </div>
      <input ref={camInput} type="file" accept="image/*" capture="environment" hidden onChange={(e) => readFile(e.target.files?.[0])} />
      <input ref={galleryInput} type="file" accept="image/*" hidden onChange={(e) => readFile(e.target.files?.[0])} />
    </div>
  );
}

/* ------------------------------ câmera: foco e foto em alta ------------------------------ */

const HIGH = { width: { ideal: 3840 }, height: { ideal: 2160 } };

/**
 * Abre a câmera. Em celulares com várias câmeras traseiras (ex.: Galaxy S24), o Chrome às vezes escolhe
 * a grande-angular, que não foca de perto e deixa a nota borrada. Aqui escolhemos a câmera principal.
 */
async function openCamera(facing: 'environment' | 'user'): Promise<MediaStream> {
  const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, ...HIGH }, audio: false });
  if (facing !== 'environment') return st;
  try {
    const current = st.getVideoTracks()[0];
    const main = await mainBackCamera();
    if (!main || main === current.getSettings().deviceId) return st;
    current.stop();
    try {
      return await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: main }, ...HIGH }, audio: false });
    } catch {
      return await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, ...HIGH }, audio: false });
    }
  } catch {
    return st;
  }
}

/** Câmera traseira principal: no Android é a de menor número ("camera2 0, facing back"). */
async function mainBackCamera(): Promise<string | null> {
  const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
  const back = cams
    .map((d) => ({ id: d.deviceId, m: /camera2 (\d+), facing back/i.exec(d.label) }))
    .filter((c): c is { id: string; m: RegExpExecArray } => !!c.m)
    .sort((a, b) => Number(a.m[1]) - Number(b.m[1]));
  return back[0]?.id ?? null;
}

/** Toque na imagem para focar naquele ponto (Chrome no Android). */
function focusAt(track: MediaStreamTrack | undefined, video: HTMLVideoElement, x: number, y: number) {
  if (!track) return;
  const r = video.getBoundingClientRect();
  const point = { x: (x - r.left) / r.width, y: (y - r.top) / r.height };
  try {
    const caps = (track.getCapabilities?.() ?? {}) as { focusMode?: string[] };
    if (!caps.focusMode?.includes('single-shot')) return;
    track
      .applyConstraints({ advanced: [{ pointsOfInterest: [point], focusMode: 'single-shot' } as MediaTrackConstraintSet] })
      .then(() => setTimeout(() => keepFocused(track), 1500))
      .catch(() => {});
  } catch { /* câmera sem esse controle */ }
}

/** Liga o foco automático contínuo quando a câmera oferece (a maioria dos Android). */
function keepFocused(track?: MediaStreamTrack) {
  try {
    const modes = (track?.getCapabilities?.() as { focusMode?: string[] } | undefined)?.focusMode ?? [];
    if (modes.includes('continuous')) {
      track!.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] }).catch(() => {});
    }
  } catch { /* câmera sem esse controle */ }
}

type ImageCaptureLike = { takePhoto: (settings?: object) => Promise<Blob> };
declare global {
  interface Window { ImageCapture?: new (track: MediaStreamTrack) => ImageCaptureLike }
}

/** Tira uma foto com a resolução total do sensor (Chrome no Android). Em outros navegadores devolve null. */
async function takeFullPhoto(track?: MediaStreamTrack): Promise<string | null> {
  if (!track || !window.ImageCapture) return null;
  try {
    const blob = await Promise.race([
      new window.ImageCapture(track).takePhoto(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('tempo')), 4000)),
    ]);
    return await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}
