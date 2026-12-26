import { BarraProgresso } from './Estados.jsx';
import { formatarBRL, formatarData, percentualArrecadado, diasRestantes, textoPrazo } from '../lib/format.js';

export function ResumoCampanha({ campanha }) {
  const pct = percentualArrecadado(campanha.arrecadado, campanha.meta);
  const dias = diasRestantes(campanha.prazo);

  return (
    <article className="resumo-campanha">
      <div className="resumo-campanha__tags">
        <span className="badge badge--ok">{campanha.categoria}</span>
        {campanha.comunidade && <span className="badge badge--suave">{campanha.comunidade}</span>}
        <span className={`badge ${dias !== null && dias < 0 ? 'badge--aviso' : 'badge--suave'}`}>
          {textoPrazo(campanha.prazo)}
        </span>
      </div>

      <h1 className="resumo-campanha__titulo">{campanha.titulo}</h1>
      <p className="resumo-campanha__descricao">{campanha.descricao || 'A campanha ainda não tem descrição.'}</p>

      <div className="arrecadacao">
        <BarraProgresso valor={campanha.arrecadado} meta={campanha.meta} rotulo={`${pct}% da meta arrecadada`} />
        <div className="arrecadacao__linha">
          <p className="arrecadacao__valor">
            <strong>{formatarBRL(campanha.arrecadado)}</strong> arrecadados
          </p>
          <p className="arrecadacao__meta">
            meta {formatarBRL(campanha.meta)} · <strong>{pct}%</strong>
          </p>
        </div>

        <dl className="arrecadacao__stats">
          <div>
            <dt>Apoiadores</dt>
            <dd>{campanha.apoiadores}</dd>
          </div>
          <div>
            <dt>Prazo</dt>
            <dd>{campanha.prazo ? formatarData(campanha.prazo) : 'Em aberto'}</dd>
          </div>
          {campanha.criador && (
            <div>
              <dt>Organizado por</dt>
              <dd>{campanha.criador}</dd>
            </div>
          )}
        </dl>
      </div>
    </article>
  );
}
