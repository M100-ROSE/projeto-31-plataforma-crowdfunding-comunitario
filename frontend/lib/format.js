export function formatarBRL(valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return 'R$ 0,00';
  return numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatarBRLCompacto(valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return 'R$ 0';
  if (Math.abs(numero) >= 1000) {
    return `R$ ${(numero / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`;
  }
  return formatarBRL(numero);
}

export function formatarData(iso) {
  if (!iso) return '—';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return String(iso);
  return data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Percentual arrecadado (0 a 100, limitado para a barra). */
export function percentualArrecadado(arrecadado, meta) {
  if (!meta || meta <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((Number(arrecadado) / Number(meta)) * 100)));
}

export function diasRestantes(prazo) {
  if (!prazo) return null;
  const fim = new Date(prazo).getTime();
  if (Number.isNaN(fim)) return null;
  const diff = Math.ceil((fim - Date.now()) / 86400000);
  return diff;
}

export function textoPrazo(prazo) {
  const dias = diasRestantes(prazo);
  if (dias === null) return 'Sem prazo definido';
  if (dias < 0) return 'Campanha encerrada';
  if (dias === 0) return 'Último dia!';
  if (dias === 1) return 'Encerra amanhã';
  return `Encerra em ${dias} dias`;
}
