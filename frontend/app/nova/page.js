import Link from 'next/link';
import { FormularioCampanha } from '../../components/FormularioCampanha.jsx';

export const metadata = {
  title: 'Criar campanha',
  description: 'Crie sua campanha de crowdfunding comunitário em poucos minutos.',
};

export default function NovaCampanhaPage() {
  return (
    <div className="pagina pagina--estreita">
      <Link href="/" className="voltar">
        ← Todas as campanhas
      </Link>
      <FormularioCampanha />
    </div>
  );
}
