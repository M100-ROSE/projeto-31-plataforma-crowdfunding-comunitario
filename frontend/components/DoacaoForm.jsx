'use client';

import { useId, useState } from 'react';
import { doar } from '../lib/api.js';
import { formatarBRL } from '../lib/format.js';

const VALORES_RAPIDOS = [25, 50, 100, 250];
const VALOR_MINIMO = 5;
const VALOR_MAXIMO = 100000;

function lerValor(texto) {
  const limpo = String(texto).replace(/\s|R\$/g, '');
  if (!limpo) return NaN;
  if (limpo.includes(',')) return Number(limpo.replace(/\./g, '').replace(',', '.'));
  return Number(limpo);
}

export function DoacaoForm({ campanha, onDoado }) {
  const idBase = useId();
  const [valor, setValor] = useState('50');
  const [nome, setNome] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);

  const numero = lerValor(valor);
  const valorValido = Number.isFinite(numero) && numero >= VALOR_MINIMO && numero <= VALOR_MAXIMO;

  async function enviar(evento) {
    evento.preventDefault();
    setErro('');
    if (!Number.isFinite(numero)) {
      setErro('Informe um valor para a doação.');
      return;
    }
    if (numero < VALOR_MINIMO) {
      setErro(`O valor mínimo da doação é ${formatarBRL(VALOR_MINIMO)}.`);
      return;
    }
    if (numero > VALOR_MAXIMO) {
      setErro('Para doações acima de R$ 100.000,00 fale diretamente com quem organiza a campanha.');
      return;
    }

    setEnviando(true);
    try {
      const resposta = await doar(campanha.id, {
        valor: Math.round(numero * 100) / 100,
        nome: nome.trim(),
        mensagem: mensagem.trim(),
      });
      setResultado(resposta);
      onDoado?.({ valor: resposta.valor, mock: resposta.mock });
      setMensagem('');
    } catch (falha) {
      setErro(falha?.message || 'Não foi possível registrar a doação. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  if (resultado) {
    return (
      <div className="doacao doacao--sucesso" role="status" aria-live="polite">
        <span className="doacao__icone" aria-hidden="true">✓</span>
        <h2>{resultado.mock ? 'Doação simulada com sucesso' : 'Doação registrada!'}</h2>
        <p className="doacao__agradecimento">
          Muito obrigado por apoiar <strong>{campanha.titulo}</strong> com{' '}
          <strong>{formatarBRL(resultado.valor)}</strong>.
        </p>
        {resultado.mock ? (
          <p className="doacao__nota">
            A API não respondeu, então a doação foi registrada apenas como demonstração neste navegador. Nenhuma cobrança
            foi realizada.
          </p>
        ) : (
          <p className="doacao__nota">
            Status: <strong>{resultado.status}</strong>
            {resultado.id ? <> · Identificador: <span className="mono">{resultado.id}</span></> : null}
          </p>
        )}
        <button type="button" className="btn btn--secundario btn--bloco" onClick={() => setResultado(null)}>
          Fazer outra doação
        </button>
      </div>
    );
  }

  return (
    <form className="doacao" onSubmit={enviar} noValidate aria-labelledby={`${idBase}-titulo`}>
      <h2 id={`${idBase}-titulo`}>Apoie esta campanha</h2>
      <p className="doacao__texto">Escolha um valor ou digite o quanto quiser doar. Toda contribuição ajuda.</p>

      {erro && (
        <div className="alerta-erro" role="alert">
          {erro}
        </div>
      )}

      <fieldset className="doacao__rapidos">
        <legend>Valores sugeridos</legend>
        <div className="doacao__chips">
          {VALORES_RAPIDOS.map((sugerido) => (
            <button
              key={sugerido}
              type="button"
              className={`doacao__chip ${Number(valor) === sugerido ? 'is-ativo' : ''}`}
              aria-pressed={Number(valor) === sugerido}
              onClick={() => {
                setValor(String(sugerido));
                setErro('');
              }}
            >
              {formatarBRL(sugerido)}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="campo">
        <label htmlFor={`${idBase}-valor`}>Valor da doação (R$)</label>
        <input
          id={`${idBase}-valor`}
          name="valor"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={valor}
          onChange={(evento) => {
            setValor(evento.target.value);
            setErro('');
          }}
          aria-invalid={Boolean(erro)}
          aria-describedby={`${idBase}-valor-dica`}
          placeholder="50,00"
        />
        <p id={`${idBase}-valor-dica`} className="campo__dica">
          Mínimo de {formatarBRL(VALOR_MINIMO)}.
        </p>
      </div>

      <div className="campo">
        <label htmlFor={`${idBase}-nome`}>Seu nome (opcional)</label>
        <input
          id={`${idBase}-nome`}
          name="nome"
          type="text"
          autoComplete="name"
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
          placeholder="Anônimo"
        />
      </div>

      <div className="campo">
        <label htmlFor={`${idBase}-mensagem`}>Mensagem de apoio (opcional)</label>
        <textarea
          id={`${idBase}-mensagem`}
          name="mensagem"
          rows={3}
          maxLength={280}
          value={mensagem}
          onChange={(evento) => setMensagem(evento.target.value)}
          placeholder="Boa sorte com a campanha!"
        />
      </div>

      <button type="submit" className="btn btn--primario btn--bloco" disabled={enviando} aria-busy={enviando}>
        {enviando && <span className="spinner spinner--escuro" aria-hidden="true" />}
        {enviando
          ? 'Registrando doação...'
          : valorValido
            ? `Doar ${formatarBRL(numero)}`
            : 'Doar'}
      </button>

      <p className="doacao__seguranca">Ao doar você concorda em ter seu nome exibido na lista de apoiadores da campanha.</p>
    </form>
  );
}
