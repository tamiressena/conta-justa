// Tela 1 — Captura da nota (Figma "01 Captura")
import React, { useEffect, useRef, useState } from 'react';
import { ImageIcon, Refresh } from '../icons';
import { BrandMark } from '../BrandMark';
import { endCameraTrip, startCameraTrip } from '../cameraTrip';

const LINES: Array<[number, number]> = [
  [120, 40], [90, 30], [150, 34], [110, 30], [130, 36], [80, 28], [120, 40], [90, 30], [150, 34], [110, 30],
  [130, 36], [80, 28], [120, 40], [90, 30], [150, 34], [110, 30], [130, 36], [80, 28], [130, 36], [80, 28],
];

/** Desenho simples de uma nota, usado na leitura quando não há foto. */
export function ReceiptPreview() {
  return (
    <div className="receipt-preview" aria-hidden="true">
      <div className="dash" />
      <div className="rlines">
        {LINES.map(([a, b], i) => (
          <div className="rline" key={i}>
            <i style={{ width: a }} />
            <i style={{ width: b }} />
          </div>
        ))}
      </div>
    </div>
  );
}

type Props = {
  onPhoto: (dataUrl: string) => void;
  openRef?: React.MutableRefObject<(() => void) | null>;
  /** Fotografa pela câmera do próprio app, sem sair da página (depois que uma foto se perdeu). */
  inApp?: boolean;
  /** Avisa que a última foto não chegou. */
  lost?: boolean;
};

export function Capture({ onPhoto, openRef, inApp = false, lost = false }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const camInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  // starting: pedindo a câmera | live: câmera ao vivo no app | blocked: permissão negada | unsupported: navegador/endereço sem acesso
  const [cam, setCam] = useState<'starting' | 'live' | 'blocked' | 'unsupported'>('starting');
  const [attempt, setAttempt] = useState(0);
  const [fileError, setFileError] = useState(false);
  const away = useRef(false); // a câmera do celular está aberta
  const reading = useRef(false); // a foto chegou e está sendo aberta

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
        // A pessoa já foi para a câmera do celular: não segura a câmera agora; liga ao voltar.
        if (away.current || document.visibilityState === 'hidden') return st.getTracks().forEach((t) => t.stop());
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
    reading.current = true;
    setFileError(false);
    const r = new FileReader();
    r.onload = () => onPhoto(String(r.result));
    r.onerror = () => {
      reading.current = false;
      away.current = false;
      endCameraTrip();
      setFileError(true);
      setAttempt((n) => n + 1);
    };
    r.readAsDataURL(f);
  };

  /**
   * O botão de foto abre a câmera do próprio celular: ela tem o foco e o tratamento de imagem do aparelho,
   * bem melhores que a câmera dentro do navegador. A imagem ao vivo fica só como fundo da tela.
   */
  const openNative = () => {
    // Solta a câmera (e a memória do vídeo) para o app de câmera do celular; ela volta quando a pessoa retorna.
    away.current = true;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    startCameraTrip();
    pick(camInput.current);
  };
  const shoot = () => {
    if (cam === 'starting') return;
    if (inApp && cam === 'live') return shootInApp();
    openNative();
  };
  /** Tira a foto da imagem ao vivo, sem abrir outro app. */
  const shootInApp = () => {
    const v = videoRef.current;
    if (!v?.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d')!.drawImage(v, 0, 0);
    onPhoto(c.toDataURL('image/jpeg', 0.95));
  };
  // Permite que o toque na splash abra a câmera do celular direto.
  if (openRef) openRef.current = openNative;

  // Ao voltar da câmera do celular (inclusive sem tirar foto), liga de novo a imagem ao vivo.
  useEffect(() => {
    let timer = 0;
    const back = () => {
      if (document.visibilityState !== 'visible') return;
      clearTimeout(timer);
      // Espera um instante: se a foto chegou, não religa a câmera enquanto ela é aberta.
      timer = window.setTimeout(resume, 700);
    };
    const resume = () => {
      if (reading.current) return;
      if (away.current) endCameraTrip();
      away.current = false;
      const ended = !stream || stream.getVideoTracks().every((t) => t.readyState === 'ended');
      if (ended && cam !== 'blocked' && cam !== 'unsupported') setAttempt((n) => n + 1);
    };
    document.addEventListener('visibilitychange', back);
    window.addEventListener('focus', back);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', back);
      window.removeEventListener('focus', back);
    };
  }, [stream, cam]);

  let title = 'Escaneie sua nota';
  let sub = 'Enquadre a nota inteira e tire a foto.';
  if (fileError) {
    title = 'Não foi possível abrir a foto';
    sub = 'Tire outra foto ou escolha uma da galeria.';
  } else if (lost) {
    title = 'A foto não chegou';
    sub = cam === 'live' || cam === 'starting'
      ? 'O celular fechou o app com a câmera aberta. Fotografe por aqui ou escolha uma foto da galeria.'
      : 'O celular fechou o app com a câmera aberta. Escolha uma foto da galeria.';
  }

  return (
    <div
      className="screen dark capture"
      onClick={(e) => {
        // Toque em qualquer parte da imagem (fora dos botões) para focar ali.
        if (stream && videoRef.current && !(e.target as HTMLElement).closest('button')) focusAt(stream.getVideoTracks()[0], videoRef.current, e.clientX, e.clientY);
      }}
    >
      {stream && <video ref={videoRef} className="cam-feed" autoPlay playsInline muted aria-label="Imagem da câmera" />}
      {stream && <div className="cam-scrim veil" />}
      <div className="cam-scrim bottom" />
      <div className="screen-top" />
      <div className="capture-title">
        <div className="brand-chip">
          <BrandMark size={24} mono="#fff" />
          <span className="wordmark">Conta Justa</span>
        </div>
      </div>
      <div className="capture-body">
        {cam !== 'live' && (
          <div className="cam-off">
            {cam === 'starting' && <p>Abrindo a câmera…</p>}
            {cam === 'blocked' && (
              <>
                <p>Permita o acesso à câmera para fotografar a nota direto no app.</p>
                <button className="btn btn-ghost" style={{ height: 44 }} onClick={() => setAttempt((n) => n + 1)}>Permitir câmera</button>
                <p className="cam-off-small">Se o aviso não aparecer, libere a câmera nas configurações do navegador para este site.</p>
              </>
            )}
            {cam === 'unsupported' && <p>A câmera ao vivo não está disponível aqui. Toque no botão abaixo para fotografar a nota.</p>}
          </div>
        )}
        <div className="capture-bottom">
          <div className="capture-copy">
            <h1 className="h1">{title}</h1>
            <p className="sub" role={fileError || lost ? 'status' : undefined}>{sub}</p>
          </div>
          <div className="cam-actions">
            <button className="cam-round" aria-label="Escolher foto da galeria" onClick={() => pick(galleryInput.current)}>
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

/** Abre o seletor já limpo, para a mesma foto poder ser escolhida de novo. */
function pick(input: HTMLInputElement | null) {
  if (!input) return;
  input.value = '';
  input.click();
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
