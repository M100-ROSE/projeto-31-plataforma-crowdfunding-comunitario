'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { obterCampanha } from '../../../lib/api.js';
import { AvisoMock, Carregando, EstadoErro } from '../../../components/Estados.jsx';
import { ResumoCampanha } from '../../../components/ResumoCampanha.jsx';
import { DoacaoForm } from '../../../components/DoacaoForm.jsx';
import { PrestacaoContas } from '../../../components/PrestacaoContas.jsx';

export default function CampanhaPage() {
  const params = useParams();
  const id = decodeURIComponent(String(params?.id ?? ''));

  const [estado, setEstado] = useState({ status: 'carregando', campanha: null, prestacao: [], mock: false, erro: null });
  const [avisoDoacao, setAvisoDoacao] = useState(null);

  const carregar = useCallback(async () => {
    if (!id) return;
    setEstado((atual) => ({ ...atual, status: 'carregando', erro: null }));
    try {
      const resposta = await obterCampanha(id);
      setEstado({
        status: 'pronto',
        campanha: resposta.dados.campanha,
        prestacao: resposta.dados.prestacao,
        mock: resposta.mock,
        erro: null,
      });
    } catch (falha) {
      setEstado({ status: 'erro', campanha: null, prestacao: [], mock: false, erro: falha?.message || 'Erro ao carregar.' });
    }
  }, [id]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function aoDoar({ valor, mock }) {
    setAvisoDoacao({ valor, mock });
    setEstado((atual) => {
      if (!atual.campanha) return atual;
      return {
        ...atual,
        campanha: {
          ...atual.campanha,
          arrecadado: atual.campanha.arrecadado + valor,
          apoiadores: atual.campanha.apoiadores + 1,
        },
      };
    });
  }

  return (
    <div className="pagina">
      <Link href="/" className="voltar">
        ← Todas as campanhas
      </Link>

      {estado.status === 'carregando' && !estado.campanha && <Carregando texto="Carregando campanha..." />}

      {estado.status === 'erro' && <EstadoErro mensagem={estado.erro} onTentar={carregar} />}

      {estado.status === 'pronto' && estado.campanha && (
        <>
          {estado.mock && (
            <AvisoMock texto="Não foi possível falar com a API — exibindo dados de exemplo desta campanha." />
          )}

          <div className="detalhe">
            <div className="detalhe__principal">
              <ResumoCampanha campanha={estado.campanha} />
              <PrestacaoContas itens={estado.prestacao} arrecadado={estado.campanha.arrecadado} />
            </div>

            <aside className="detalhe__lateral" aria-label="Fazer uma doação">
              <DoacaoForm campanha={estado.campanha} onDoado={aoDoar} />
              {avisoDoacao && (
                <p className="detalhe__nota" role="status">
                  {avisoDoacao.mock
                    ? 'Valores exibidos incluem a doação simulada desta sessão.'
                    : 'Valores atualizados com a sua doação.'}
                </p>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
