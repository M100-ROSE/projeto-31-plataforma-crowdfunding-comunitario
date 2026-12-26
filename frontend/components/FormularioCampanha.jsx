'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { criarCampanha } from '../lib/api.js';
import { formatarBRL } from '../lib/format.js';

const CATEGORIAS = ['Alimentação', 'Educação', 'Saúde', 'Infraestrutura', 'Cultura', 'Meio ambiente', 'Outros'];
const HOJE = new Date().toISOString().slice(0, 10);

const CAMPOS_INICIAIS = {
  titulo: '',
  descricao: '',
  categoria: 'Alimentação',
  comunidade: '',
  criador: '',
  meta: '',
  prazo: '',
};

function lerValorMonetario(texto) {
  const limpo = String(texto).replace(/\s|R\$/g, '');
  if (!limpo) return NaN;
  if (limpo.includes(',')) return Number(limpo.replace(/\./g, '').replace(',', '.'));
  return Number(limpo);
}

export function FormularioCampanha() {
  const idBase = useId();
  const [campos, setCampos] = useState(CAMPOS_INICIAIS);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);

  function alterar(campo) {
    return (evento) => {
      const valor = evento.target.value;
      setCampos((atual) => ({ ...atual, [campo]: valor }));
      setErros((atuais) => ({ ...atuais, [campo]: undefined }));
    };
  }

  function validar() {
    const novos = {};
    if (campos.titulo.trim().length < 5) {
      novos.titulo = 'Dê um título com pelo menos 5 caracteres.';
    }
    if (campos.descricao.trim().length < 30) {
      novos.descricao = 'Descreva a campanha com pelo menos 30 caracteres: objetivo, impacto e como o dinheiro será usado.';
    }
    const meta = lerValorMonetario(campos.meta);
    if (!Number.isFinite(meta) || meta < 100) {
      novos.meta = 'A meta deve ser de pelo menos R$ 100,00.';
    } else if (meta > 10000000) {
      novos.meta = 'A meta máxima permitida é R$ 10.000.000,00.';
    }
    if (campos.criador.trim().length < 3) {
      novos.criador = 'Informe quem está organizando a campanha.';
    }
    if (campos.prazo) {
      const fim = new Date(`${campos.prazo}T23:59:59`);
      if (Number.isNaN(fim.getTime()) || fim.getTime() < Date.now()) {
        novos.prazo = 'Escolha uma data futura (ou deixe em branco para uma campanha sem prazo).';
      }
    }
    return novos;
  }

  async function enviar(evento) {
    evento.preventDefault();
    setErroGeral('');
    const novosErros = validar();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setEnviando(true);
    try {
      const campanha = await criarCampanha({
        titulo: campos.titulo.trim(),
        descricao: campos.descricao.trim(),
        categoria: campos.categoria,
        comunidade: campos.comunidade.trim(),
        criador: campos.criador.trim(),
        meta: Math.round(lerValorMonetario(campos.meta) * 100) / 100,
        prazo: campos.prazo ? new Date(`${campos.prazo}T23:59:59`).toISOString() : null,
      });
      setResultado(campanha);
    } catch (falha) {
      setErroGeral(falha?.message || 'Não foi possível criar a campanha. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  if (resultado) {
    const { dados: campanha, mock } = resultado;
    return (
      <section className="sucesso-cartao" aria-labelledby="titulo-criada" role="status" aria-live="polite">
        <span className="sucesso-cartao__icone" aria-hidden="true">✓</span>
        <h1 id="titulo-criada">{mock ? 'Campanha criada em modo demonstração' : 'Campanha publicada!'}</h1>
        <p className="texto-suave">
          {mock
            ? 'A API não respondeu, então a campanha existe apenas neste navegador durante a sessão. Nada foi enviado ao servidor.'
            : 'Sua campanha já está no ar e pode receber doações. Compartilhe o link com a sua comunidade.'}
        </p>

        <dl className="resumo">
          <div className="resumo__linha">
            <dt>Título</dt>
            <dd>{campanha.titulo}</dd>
          </div>
          <div className="resumo__linha">
            <dt>Categoria</dt>
            <dd>{campanha.categoria}</dd>
          </div>
          <div className="resumo__linha">
            <dt>Meta</dt>
            <dd>{formatarBRL(campanha.meta)}</dd>
          </div>
          <div className="resumo__linha">
            <dt>Identificador</dt>
            <dd className="mono">{campanha.id}</dd>
          </div>
        </dl>

        <div className="sucesso-cartao__acoes">
          <Link href={`/campanhas/${encodeURIComponent(campanha.id)}`} className="btn btn--primario btn--bloco">
            Ver página da campanha
          </Link>
          <button type="button" className="btn btn--secundario btn--bloco" onClick={() => setResultado(null)}>
            Criar outra campanha
          </button>
        </div>
      </section>
    );
  }

  const metaNumero = lerValorMonetario(campos.meta);

  return (
    <form className="form-cartao" onSubmit={enviar} noValidate aria-labelledby={`${idBase}-titulo`}>
      <div className="form-cartao__cabecalho">
        <p className="hero__selo">Nova campanha</p>
        <h1 id={`${idBase}-titulo`}>Conte o que você quer transformar</h1>
        <p className="texto-suave">
          Capriche na descrição: campanhas com objetivo claro e prestação de contas transparente recebem mais apoio.
        </p>
      </div>

      {erroGeral && (
        <div className="alerta-erro" role="alert">
          {erroGeral}
        </div>
      )}

      <div className="campo">
        <label htmlFor={`${idBase}-titulo`}>Título da campanha</label>
        <input
          id={`${idBase}-titulo`}
          name="titulo"
          type="text"
          value={campos.titulo}
          onChange={alterar('titulo')}
          maxLength={120}
          aria-invalid={Boolean(erros.titulo)}
          aria-describedby={erros.titulo ? `${idBase}-erro-titulo` : undefined}
          placeholder="Ex.: Horta comunitária no bairro"
          required
        />
        {erros.titulo && (
          <p id={`${idBase}-erro-titulo`} className="campo__erro">
            {erros.titulo}
          </p>
        )}
      </div>

      <div className="campo">
        <label htmlFor={`${idBase}-descricao`}>Descrição</label>
        <textarea
          id={`${idBase}-descricao`}
          name="descricao"
          rows={5}
          value={campos.descricao}
          onChange={alterar('descricao')}
          aria-invalid={Boolean(erros.descricao)}
          aria-describedby={`${idBase}-${erros.descricao ? 'erro-descricao' : 'dica-descricao'}`}
          placeholder="Qual é o problema, qual a solução e como o dinheiro será usado?"
          required
        />
        {erros.descricao ? (
          <p id={`${idBase}-erro-descricao`} className="campo__erro">
            {erros.descricao}
          </p>
        ) : (
          <p id={`${idBase}-dica-descricao`} className="campo__dica">
            Mínimo de 30 caracteres. Seja específico sobre o impacto na comunidade.
          </p>
        )}
      </div>

      <div className="form__grade">
        <div className="campo">
          <label htmlFor={`${idBase}-categoria`}>Categoria</label>
          <select id={`${idBase}-categoria`} name="categoria" value={campos.categoria} onChange={alterar('categoria')}>
            {CATEGORIAS.map((categoria) => (
              <option key={categoria} value={categoria}>
                {categoria}
              </option>
            ))}
          </select>
        </div>

        <div className="campo">
          <label htmlFor={`${idBase}-comunidade`}>Comunidade / local (opcional)</label>
          <input
            id={`${idBase}-comunidade`}
            name="comunidade"
            type="text"
            value={campos.comunidade}
            onChange={alterar('comunidade')}
            placeholder="Ex.: Bairro Quintal do Sol"
          />
        </div>

        <div className="campo">
          <label htmlFor={`${idBase}-meta`}>Meta de arrecadação (R$)</label>
          <input
            id={`${idBase}-meta`}
            name="meta"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={campos.meta}
            onChange={alterar('meta')}
            aria-invalid={Boolean(erros.meta)}
            aria-describedby={`${idBase}-${erros.meta ? 'erro-meta' : 'dica-meta'}`}
            placeholder="18000,00"
            required
          />
          {erros.meta ? (
            <p id={`${idBase}-erro-meta`} className="campo__erro">
              {erros.meta}
            </p>
          ) : (
            <p id={`${idBase}-dica-meta`} className="campo__dica">
              {Number.isFinite(metaNumero) && metaNumero >= 100
                ? `Serão ${formatarBRL(metaNumero)} para atingir a meta.`
                : 'Mínimo de R$ 100,00.'}
            </p>
          )}
        </div>

        <div className="campo">
          <label htmlFor={`${idBase}-prazo`}>Prazo (opcional)</label>
          <input
            id={`${idBase}-prazo`}
            name="prazo"
            type="date"
            min={HOJE}
            value={campos.prazo}
            onChange={alterar('prazo')}
            aria-invalid={Boolean(erros.prazo)}
            aria-describedby={`${idBase}-${erros.prazo ? 'erro-prazo' : 'dica-prazo'}`}
          />
          {erros.prazo ? (
            <p id={`${idBase}-erro-prazo`} className="campo__erro">
              {erros.prazo}
            </p>
          ) : (
            <p id={`${idBase}-dica-prazo`} className="campo__dica">
              Em branco = campanha sem data para encerrar.
            </p>
          )}
        </div>
      </div>

      <div className="campo">
        <label htmlFor={`${idBase}-criador`}>Quem está organizando</label>
        <input
          id={`${idBase}-criador`}
          name="criador"
          type="text"
          autoComplete="organization"
          value={campos.criador}
          onChange={alterar('criador')}
          aria-invalid={Boolean(erros.criador)}
          aria-describedby={erros.criador ? `${idBase}-erro-criador` : undefined}
          placeholder="Ex.: Associação de Moradores Vila Esperança"
          required
        />
        {erros.criador && (
          <p id={`${idBase}-erro-criador`} className="campo__erro">
            {erros.criador}
          </p>
        )}
      </div>

      <div className="form-cartao__acoes">
        <button type="submit" className="btn btn--primario btn--bloco" disabled={enviando} aria-busy={enviando}>
          {enviando && <span className="spinner spinner--escuro" aria-hidden="true" />}
          {enviando ? 'Publicando campanha...' : 'Publicar campanha'}
        </button>
        <Link href="/" className="btn btn--secundario btn--bloco">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
