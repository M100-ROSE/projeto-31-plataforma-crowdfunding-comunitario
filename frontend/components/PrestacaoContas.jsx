import { formatarBRL, formatarData } from '../lib/format.js';

export function PrestacaoContas({ itens, arrecadado }) {
  const total = itens.reduce((soma, item) => soma + item.valor, 0);
  const saldo = Math.max(0, Number(arrecadado || 0) - total);

  return (
    <section className="prestacao" aria-labelledby="titulo-prestacao">
      <div className="prestacao__cabecalho">
        <div>
          <h2 id="titulo-prestacao">Prestação de contas</h2>
          <p className="texto-suave">Veja como os recursos arrecadados estão sendo usados.</p>
        </div>
        <div className="prestacao__total">
          <span>Total utilizado</span>
          <strong>{formatarBRL(total)}</strong>
        </div>
      </div>

      {itens.length === 0 ? (
        <p className="prestacao__vazio">
          Nenhum gasto foi lançado ainda. Assim que a campanha começar a usar os recursos, os lançamentos aparecem aqui
          com descrição, data e valor.
        </p>
      ) : (
        <div className="tabela-rolagem">
          <table className="tabela">
            <caption className="sr-only">Lançamentos da prestação de contas</caption>
            <thead>
              <tr>
                <th scope="col">Descrição</th>
                <th scope="col">Categoria</th>
                <th scope="col">Data</th>
                <th scope="col" className="tabela__num">Valor</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((item) => (
                <tr key={item.id}>
                  <td>{item.descricao}</td>
                  <td>
                    <span className="badge badge--suave">{item.categoria}</span>
                  </td>
                  <td>{formatarData(item.data)}</td>
                  <td className="tabela__num">{formatarBRL(item.valor)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={3}>
                  Total utilizado
                </th>
                <td className="tabela__num">{formatarBRL(total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {itens.length > 0 && arrecadado > 0 && (
        <p className="prestacao__nota">
          Saldo disponível para novos gastos: <strong>{formatarBRL(saldo)}</strong> (arrecadado menos o total utilizado).
        </p>
      )}
    </section>
  );
}
