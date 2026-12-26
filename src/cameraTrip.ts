// Ida à câmera do celular. Com pouca memória, o Android pode fechar a página enquanto a câmera está aberta:
// ao voltar, ela recarrega do zero e a foto não chega. Uma marca (só o horário, nada da nota) guardada na aba
// permite perceber isso quando o app abre de novo.

const KEY = 'conta-justa:camera';
const MAX_AGE_MS = 15 * 60_000;

/** Marca que a câmera do celular foi aberta. */
export function startCameraTrip() {
  try {
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch { /* navegador sem armazenamento: segue sem o aviso */ }
}

/** A pessoa voltou e a página continuou viva: apaga a marca. */
export function endCameraTrip() {
  try {
    sessionStorage.removeItem(KEY);
  } catch { /* idem */ }
}

function takeLostTrip(): boolean {
  try {
    const at = Number(sessionStorage.getItem(KEY));
    sessionStorage.removeItem(KEY);
    return at > 0 && Date.now() - at < MAX_AGE_MS;
  } catch {
    return false;
  }
}

/** true quando a página recarregou com a câmera do celular aberta. Lido uma única vez, ao abrir o app. */
export const photoWasLost = takeLostTrip();
