export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/+$/, '');

const TIMEOUT_MS = 8000;

// ---------------------------------------------------------------------------
// Requisição base
// ---------------------------------------------------------------------------

async function request(path, { method = 'GET', body } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const resposta = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      cache: 'no-store',
    });

    const texto = await resposta.text();
    let dados = null;
    if (texto) {
      try {
        dados = JSON.parse(texto);
      } catch {
        dados = null;
      }
    }

    if (!resposta.ok) {
      const mensagem =
        (dados && (dados.mensagem || dados.erro || dados.message || dados.detail)) ||
        `A API respondeu com erro ${resposta.status}.`;
      const erro = new Error(mensagem);
      erro.status = resposta.status;
      throw erro;
    }
    return dados;
  } finally {
    clearTimeout(timer);
  }
}

function comoLista(dados, chaves) {
  if (Array.isArray(dados)) return dados;
  if (dados && typeof dados === 'object') {
    for (const chave of chaves) {
      if (Array.isArray(dados[chave])) return dados[chave];
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Normalização
// ---------------------------------------------------------------------------

function numeroOuZero(...valores) {
  for (const valor of valores) {
    if (valor === null || valor === undefined || valor === '') continue;
    const numero = typeof valor === 'string' ? Number(valor.replace(',', '.')) : Number(valor);
    if (Number.isFinite(numero)) return numero;
  }
  return 0;
}

export function normalizarCampanha(c, indice = 0) {
  return {
    id: c?.id ?? c?._id ?? c?.slug ?? `campanha-${indice + 1}`,
    titulo: c?.titulo ?? c?.nome ?? c?.title ?? 'Campanha sem título',
    descricao: c?.descricao ?? c?.resumo ?? c?.description ?? '',
    categoria: c?.categoria ?? c?.category ?? 'Comunitária',
    comunidade: c?.comunidade ?? c?.local ?? c?.bairro ?? '',
    meta: numeroOuZero(c?.meta, c?.objetivo, c?.metaValor, c?.goal),
    arrecadado: numeroOuZero(c?.arrecadado, c?.valorArrecadado, c?.totalDoado, c?.raised),
    apoiadores: numeroOuZero(c?.apoiadores, c?.totalApoiadores, c?.doadores, c?.backers),
    prazo: c?.prazo ?? c?.dataFim ?? c?.encerraEm ?? c?.deadline ?? null,
    criador: c?.criador ?? c?.responsavel ?? c?.organizador ?? c?.usuario?.nome ?? null,
    criadaEm: c?.criadaEm ?? c?.createdAt ?? null,
  };
}

function normalizarPrestacao(item, indice = 0) {
  return {
    id: item?.id ?? `despesa-${indice + 1}`,
    descricao: item?.descricao ?? item?.titulo ?? item?.item ?? item?.nome ?? 'Lançamento',
    valor: numeroOuZero(item?.valor, item?.montante, item?.quantia),
    data: item?.data ?? item?.dataGasto ?? item?.criadoEm ?? item?.createdAt ?? null,
    categoria: item?.categoria ?? item?.tipo ?? 'Geral',
  };
}

// ---------------------------------------------------------------------------
// Dados de exemplo (fallback quando a API não responde)
// ---------------------------------------------------------------------------

function emDias(dias) {
  return new Date(Date.now() + dias * 86400000).toISOString();
}

export const MOCK_CAMPANHAS = [
  {
    id: 'horta-comunitaria',
    titulo: 'Horta comunitária no Quintal do Sol',
    descricao:
      'Queremos transformar um terreno abandonado do bairro em uma horta coletiva que vai fornecer verduras orgânicas para 40 famílias e oficinas de compostagem para as escolas da região.',
    categoria: 'Alimentação',
    comunidade: 'Bairro Quintal do Sol',
    meta: 18000,
    arrecadado: 11450,
    apoiadores: 96,
    prazo: emDias(18),
    criador: 'Associação Quintal Verde',
    criadaEm: emDias(-42),
  },
  {
    id: 'biblioteca-bairro',
    titulo: 'Biblioteca livre na praça central',
    descricao:
      'Uma casinha de livros + espaço de leitura coberto, com acervo comunitário e clube de leitura semanal para crianças e adolescentes.',
    categoria: 'Educação',
    comunidade: 'Centro',
    meta: 12000,
    arrecadado: 12300,
    apoiadores: 154,
    prazo: emDias(3),
    criador: 'Coletivo Página Aberta',
    criadaEm: emDias(-60),
  },
  {
    id: 'fundo-reforma',
    titulo: 'Reforma do salão comunitário',
    descricao:
      'O salão onde acontecem festas juninas, mutirões de saúde e aulas de reforço precisa de telhado novo, acessibilidade e pintura.',
    categoria: 'Infraestrutura',
    comunidade: 'Vila Esperança',
    meta: 35000,
    arrecadado: 8750,
    apoiadores: 61,
    prazo: emDias(40),
    criador: 'Sociedade de Moradores Vila Esperança',
    criadaEm: emDias(-15),
  },
  {
    id: 'cozinha-solidaria',
    titulo: 'Cozinha solidária aos sábados',
    descricao:
      'Equipar a cozinha da paróquia para servir 200 refeições por sábado a pessoas em situação de vulnerabilidade durante o inverno.',
    categoria: 'Alimentação',
    comunidade: 'Jardim das Flores',
    meta: 9000,
    arrecadado: 4120,
    apoiadores: 38,
    prazo: emDias(25),
    criador: 'Grupo Mesa Cheia',
    criadaEm: emDias(-20),
  },
];

const MOCK_PRESTACOES = {
  'horta-comunitaria': [
    { id: 'p1', descricao: 'Sementes, mudas e substrato orgânico', valor: 2350, data: emDias(-20), categoria: 'Insumos' },
    { id: 'p2', descricao: 'Cercamento de madeira reciclada (30 m)', valor: 3100, data: emDias(-12), categoria: 'Estrutura' },
    { id: 'p3', descricao: 'Oficina de compostagem com educadores', valor: 1200, data: emDias(-5), categoria: 'Formação' },
  ],
  'biblioteca-bairro': [
    { id: 'p1', descricao: 'Caixa de leitura e estrutura coberta', valor: 6800, data: emDias(-30), categoria: 'Estrutura' },
    { id: 'p2', descricao: 'Compra de 320 livros infantojuvenis', valor: 3900, data: emDias(-14), categoria: 'Acervo' },
  ],
  'fundo-reforma': [
    { id: 'p1', descricao: 'Projeto arquitetônico de acessibilidade', valor: 1800, data: emDias(-6), categoria: 'Projeto' },
  ],
  'cozinha-solidaria': [
    { id: 'p1', descricao: 'Fogão industrial de 6 bocas', valor: 2900, data: emDias(-8), categoria: 'Equipamentos' },
    { id: 'p2', descricao: 'Utensílios e panelas', valor: 640, data: emDias(-2), categoria: 'Equipamentos' },
  ],
};

const CHAVE_MOCK_CRIADAS = 'raiz.campanhas.mock';

function lerMockCriadas() {
  try {
    if (typeof window === 'undefined') return [];
    const bruto = window.sessionStorage.getItem(CHAVE_MOCK_CRIADAS);
    const lista = bruto ? JSON.parse(bruto) : [];
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

function salvarMockCriada(campanha) {
  try {
    if (typeof window === 'undefined') return;
    const atuais = lerMockCriadas();
    window.sessionStorage.setItem(CHAVE_MOCK_CRIADAS, JSON.stringify([campanha, ...atuais]));
  } catch {
    /* sessionStorage indisponível: a campanha segue visível só no estado da página */
  }
}

function campanhaMockPorId(id) {
  const criada = lerMockCriadas().find((c) => String(c.id) === String(id));
  if (criada) return criada;
  const encontrada = MOCK_CAMPANHAS.find((c) => String(c.id) === String(id));
  if (encontrada) return encontrada;
  return {
    ...MOCK_CAMPANHAS[0],
    id,
    titulo: `Campanha "${id}" (exemplo)`,
  };
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

/** GET /api/campanhas */
export async function listarCampanhas() {
  try {
    const dados = await request('/api/campanhas');
    const lista = comoLista(dados, ['campanhas', 'dados', 'items']);
    if (!lista) throw new Error('Resposta sem campanhas.');
    return { dados: lista.map(normalizarCampanha), mock: false };
  } catch (erro) {
    return { dados: MOCK_CAMPANHAS.map(normalizarCampanha), mock: true, motivo: erro.message };
  }
}

/** GET /api/campanhas/:id e GET /api/campanhas/:id/prestacao-contas */
export async function obterCampanha(id) {
  const caminho = `/api/campanhas/${encodeURIComponent(id)}`;
  let mock = false;
  let campanha = null;
  let prestacao = null;

  try {
    const dados = await request(caminho);
    const bruto = dados && typeof dados === 'object' && dados.campanha && typeof dados.campanha === 'object' ? dados.campanha : dados;
    if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) throw new Error('Resposta inesperada da API.');
    campanha = normalizarCampanha(bruto);
    if (Array.isArray(dados.prestacaoContas)) {
      prestacao = dados.prestacaoContas.map(normalizarPrestacao);
    }
  } catch {
    mock = true;
    campanha = normalizarCampanha(campanhaMockPorId(id));
  }

  if (prestacao === null) {
    try {
      const dadosPrestacao = await request(`${caminho}/prestacao-contas`);
      const lista = comoLista(dadosPrestacao, ['prestacaoContas', 'prestacoes', 'lancamentos', 'despesas', 'dados', 'items']);
      prestacao = (lista || []).map(normalizarPrestacao);
    } catch {
      if (mock) {
        prestacao = (MOCK_PRESTACOES[String(id)] || []).map(normalizarPrestacao);
      } else {
        prestacao = [];
      }
    }
  }

  return { dados: { campanha, prestacao }, mock };
}

/** POST /api/campanhas/:id/doacoes */
export async function doar(id, { valor, nome, mensagem }) {
  const corpo = { valor, nome: nome || undefined, mensagem: mensagem || undefined };
  try {
    const dados = await request(`/api/campanhas/${encodeURIComponent(id)}/doacoes`, { method: 'POST', body: corpo });
    return {
      id: dados?.id || dados?.doacaoId || null,
      status: dados?.status || 'registrada',
      valor,
      mock: false,
    };
  } catch (erro) {
    if (erro.status && erro.status >= 400 && erro.status < 500) throw erro;
    return {
      id: `mock-doacao-${Date.now()}`,
      status: 'simulada',
      valor,
      mock: true,
      motivo: erro.message,
    };
  }
}

/** POST /api/campanhas */
export async function criarCampanha(payload) {
  try {
    const dados = await request('/api/campanhas', { method: 'POST', body: payload });
    const bruto = dados && typeof dados === 'object' && dados.campanha ? dados.campanha : dados;
    const campanha = normalizarCampanha({ ...payload, ...(bruto && typeof bruto === 'object' ? bruto : {}), id: bruto?.id ?? `mock-${Date.now()}` });
    return { dados: campanha, mock: false };
  } catch (erro) {
    if (erro.status && erro.status >= 400 && erro.status < 500) throw erro;
    const campanha = normalizarCampanha({ ...payload, id: `mock-${Date.now()}`, arrecadado: 0, apoiadores: 0 }, 0);
    salvarMockCriada(campanha);
    return { dados: campanha, mock: true, motivo: erro.message };
  }
}
