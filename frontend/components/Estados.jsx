import { percentualArrecadado } from '../lib/format.js';

export function AvisoMock({ texto }) {
  return (
    <div className="aviso-mock" role="status">
      <span aria-hidden="true">⚠</span>
      <span>{texto || 'API indisponível no momento — exibindo dados de exemplo.'}</span>
    </div>
  );
}

export function Carregando({ texto = 'Carregando...' }) {
  return (
    <div className="estado-carregando" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}

export function EstadoErro({ titulo = 'Não foi possível carregar', mensagem, onTentar }) {
  return (
    <div className="estado-vazio estado-vazio--erro" role="alert">
      <span className="estado-vazio__icone" aria-hidden="true">!</span>
      <h2 className="estado-vazio__titulo">{titulo}</h2>
      <p className="estado-vazio__texto">{mensagem || 'Ocorreu um erro inesperado. Tente novamente.'}</p>
      {onTentar && (
        <button type="button" className="btn btn--primario" onClick={onTentar}>
          Tentar novamente
        </button>
      )}
    </div>
  );
}

export function EstadoVazio({ icone = '🌱', titulo, mensagem, children }) {
  return (
    <div className="estado-vazio">
      <span className="estado-vazio__icone" aria-hidden="true">{icone}</span>
      <h2 className="estado-vazio__titulo">{titulo}</h2>
      {mensagem && <p className="estado-vazio__texto">{mensagem}</p>}
      {children}
    </div>
  );
}

export function BarraProgresso({ valor, meta, rotulo }) {
  const pct = percentualArrecadado(valor, meta);
  return (
    <div
      className="barra"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={rotulo || `Progresso da arrecadação: ${pct}% da meta`}
    >
      <span
        className={`barra__preenchimento ${pct >= 100 ? 'barra__preenchimento--completa' : ''}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
