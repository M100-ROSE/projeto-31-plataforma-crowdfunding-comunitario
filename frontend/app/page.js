'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { listarCampanhas } from '../lib/api.js';
import { formatarBRL } from '../lib/format.js';
import { CampanhaCard } from '../components/CampanhaCard.jsx';
import { AvisoMock, Carregando, EstadoErro, EstadoVazio } from '../components/Estados.jsx';

export default function HomePage() {
  const [estado, setEstado] = useState({ status: 'carregando', campanhas: [], mock: false });
  const [categoria, setCategoria] = useState('todas');

  const carregar = useCallback(async () => {
    setEstado({ status: 'carregando', campanhas: [], mock: false });
    const resposta = await listarCampanhas();
    setEstado({ status: 'pronto', campanhas: resposta.dados, mock: resposta.mock });
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const categorias = useMemo(
    () => ['todas', ...Array.from(new Set(estado.campanhas.map((c) => c.categoria)))],
    [estado.campanhas],
  );

  const visiveis = useMemo(
    () => (categoria === 'todas' ? estado.campanhas : estado.campanhas.filter((c) => c.categoria === categoria)),
    [estado.campanhas, categoria],
  );

  const totais = useMemo(
    () =>
      estado.campanhas.reduce(
        (soma, c) => ({ arrecadado: soma.arrecadado + c.arrecadado, apoiadores: soma.apoiadores + c.apoiadores }),
        { arrecadado: 0, apoiadores: 0 },
      ),
    [estado.campanhas],
  );

  return (
    <div className="pagina">
      <section className="hero">
        <p className="hero__selo">Crowdfunding comunitário</p>
        <h1>Financie o que transforma o seu bairro</h1>
        <p className="hero__texto">
          Campanhas criadas por coletivos, associações e vizinhos. Escolha uma causa, apoie com o valor que puder e
          acompanhe a prestação de contas de cada centavo.
        </p>
        {estado.status === 'pronto' && estado.campanhas.length > 0 && (
          <dl className="hero__numeros">
            <div>
              <dt>Campanhas ativas</dt>
              <dd>{estado.campanhas.length}</dd>
            </div>
            <div>
              <dt>Arrecadado em conjunto</dt>
              <dd>{formatarBRL(totais.arrecadado)}</dd>
            </div>
            <div>
              <dt>Apoiadores</dt>
              <dd>{totais.apoiadores}</dd>
            </div>
          </dl>
        )}
      </section>

      {estado.status === 'carregando' && <Carregando texto="Carregando campanhas..." />}

      {estado.status === 'erro' && <EstadoErro mensagem={estado.erro} onTentar={carregar} />}

      {estado.status === 'pronto' && (
        <section aria-labelledby="titulo-campanhas">
          <div className="cabecalho-secao">
            <h2 id="titulo-campanhas">Campanhas em andamento</h2>
            {categorias.length > 2 && (
              <div className="filtros" role="group" aria-label="Filtrar por categoria">
                {categorias.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`filtro ${categoria === cat ? 'is-ativo' : ''}`}
                    aria-pressed={categoria === cat}
                    onClick={() => setCategoria(cat)}
                  >
                    {cat === 'todas' ? 'Todas' : cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {estado.mock && <AvisoMock texto="Não foi possível falar com a API — exibindo campanhas de exemplo." />}

          {visiveis.length === 0 ? (
            <EstadoVazio
              icone="🌱"
              titulo="Nenhuma campanha por aqui"
              mensagem="Ainda não há campanhas nesta categoria. Que tal criar a primeira e mobilizar sua comunidade?"
            >
              <Link href="/nova" className="btn btn--primario">
                Criar campanha
              </Link>
            </EstadoVazio>
          ) : (
            <div className="grade-campanhas">
              {visiveis.map((campanha) => (
                <CampanhaCard key={campanha.id} campanha={campanha} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
