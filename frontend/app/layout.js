import Link from 'next/link';
import './globals.css';

export const metadata = {
  title: {
    default: 'Raiz — Crowdfunding comunitário',
    template: '%s · Raiz',
  },
  description:
    'Financie projetos que transformam o seu bairro: campanhas criadas por coletivos e associações, com prestação de contas transparente.',
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>
        <a className="pular" href="#conteudo">Pular para o conteúdo</a>

        <header className="topbar">
          <div className="topbar__inner">
            <Link href="/" className="marca" aria-label="Raiz — página inicial">
              <span className="marca__icone" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 21V11" />
                  <path d="M12 13C8 13 5 10 5 6c4 0 7 3 7 7Z" />
                  <path d="M12 11c0-4 3-7 7-7 0 4-3 7-7 7Z" />
                </svg>
              </span>
              <span>Raiz</span>
            </Link>

            <nav className="nav" aria-label="Navegação principal">
              <Link href="/" className="nav__item">
                Campanhas
              </Link>
              <Link href="/nova" className="btn btn--primario btn--pequeno">
                Criar campanha
              </Link>
            </nav>
          </div>
        </header>

        <main id="conteudo" className="conteudo" tabIndex={-1}>
          {children}
        </main>

        <footer className="rodape">
          <p>Raiz · Crowdfunding comunitário — protótipo em ambiente de demonstração. Nenhuma transação financeira real é realizada.</p>
        </footer>
      </body>
    </html>
  );
}
