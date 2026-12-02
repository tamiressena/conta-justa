// Folha para informar a chave da Gemini API. A chave fica só nesta aba (apagada ao fechar).
import { useState } from 'react';
import { getApiKey, setApiKey } from '../reader';
import { DemoBanner, Modal } from '../ui';

export function KeySheet({ onClose, onSaved, onSample }: { onClose: () => void; onSaved: () => void; onSample?: () => void }) {
  const current = getApiKey();
  const [value, setValue] = useState(current ?? '');
  const valid = value.trim().length >= 20;
  return (
    <Modal label="Ativar leitura inteligente" onClose={onClose}>
      <div className="sum-title">Ativar leitura inteligente</div>
      <p className="sub">
        A leitura das notas usa a Gemini, do Google. Cole aqui a sua chave gratuita da Gemini API. Para criar uma, entre em{' '}
        <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">aistudio.google.com/apikey</a> e toque em "Create API key".
      </p>
      <label className="field">Chave da Gemini API
        <input
          type="password" autoComplete="off" spellCheck={false} placeholder="AIza…"
          value={value} onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <DemoBanner>
        A chave fica só nesta aba e é apagada quando você fecha o app. No plano gratuito, o Google pode usar as fotos enviadas para melhorar os
        produtos dele. Evite fotografar notas com CPF ou dados pessoais.
      </DemoBanner>
      <button className="btn btn-primary" disabled={!valid} onClick={() => { setApiKey(value); onSaved(); }}>Salvar e ler a nota</button>
      {current && <button className="btn btn-outline btn-danger" onClick={() => { setApiKey(null); setValue(''); }}>Remover chave</button>}
      {onSample && <button className="btn-text" onClick={onSample}>Usar a nota de exemplo</button>}
    </Modal>
  );
}
