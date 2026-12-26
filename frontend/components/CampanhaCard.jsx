import Link from 'next/link';
import { BarraProgresso } from './Estados.jsx';
import { formatarBRL, percentualArrecadado, textoPrazo } from '../lib/format.js';

export function CampanhaCard({ campanha }) {
  const pct = percentualArrecadado(campanha.arrecadado, campanha.meta);

  return (
    <article className="card-campanha">
      <div className="card-campanha__topo">
        <span className="badge badge--ok">{campanha.categoria}</span>
        {pct >= 100 ? (
          <span className="badge badge--sucesso">Meta atingida</span>
        ) : (
          <span className="badge badge--suave">{textoPrazo(campanha.prazo)}</span>
        )}
      </div>

      <h3 className="card-campanha__titulo">
        <Link href={`/campanhas/${encodeURIComponent(campanha.id)}`} className="card-campanha__link">
          {campanha.titulo}
        </Link>
      </h3>

      <p className="card-campanha__descricao">{campanha.descricao}</p>

      <div className="card-campanha__progresso">
        <BarraProgresso
          valor={campanha.arrecadado}
          meta={campanha.meta}
          rotulo={`${campanha.titulo}: ${pct}% da meta`}
        />
        <div className="card-campanha__valores">
          <span>
            <strong>{formatarBRL(campanha.arrecadado)}</strong> de {formatarBRL(campanha.meta)}
          </span>
          <span className="card-campanha__pct">{pct}%</span>
        </div>
      </div>

      <div className="card-campanha__rodape">
        <span>{campanha.apoiadores} {campanha.apoiadores === 1 ? 'apoiador' : 'apoiadores'}</span>
        {campanha.comunidade && <span>{campanha.comunidade}</span>}
        <span className="card-campanha__cta" aria-hidden="true">Ver campanha →</span>
      </div>
    </article>
  );
}
