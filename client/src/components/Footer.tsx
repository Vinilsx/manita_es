import { Hand } from "lucide-react";
import { Link } from "wouter";

export default function Footer() {
  return (
    <footer className="border-t border-border/60 bg-secondary/30">
      <div className="container py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <Hand className="h-4 w-4 text-white" strokeWidth={2.5} />
              </div>
              <span className="text-lg font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>ManitaPro</span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Tu pedido, tu manita.<br />Profesionales al clic.
            </p>
          </div>

          {/* Clientes */}
          <div>
            <h4 className="text-sm font-semibold mb-3">Para clientes</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/categorias" className="hover:text-foreground transition-colors">Ver categorías</Link></li>
              <li><Link href="/solicitar" className="hover:text-foreground transition-colors">Solicitar servicio</Link></li>
              <li><Link href="/mis-solicitudes" className="hover:text-foreground transition-colors">Mis solicitudes</Link></li>
            </ul>
          </div>

          {/* Profesionales */}
          <div>
            <h4 className="text-sm font-semibold mb-3">Para profesionales</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/profesionales" className="hover:text-foreground transition-colors">Cómo funciona</Link></li>
              <li><Link href="/pro/dashboard" className="hover:text-foreground transition-colors">Mi dashboard</Link></li>
              <li><Link href="/pro/tokens" className="hover:text-foreground transition-colors">Comprar tokens</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-sm font-semibold mb-3">Legal</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><span className="cursor-default">Términos de uso</span></li>
              <li><span className="cursor-default">Política de privacidad</span></li>
              <li><span className="cursor-default">Cookies</span></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} ManitaPro. Todos los derechos reservados.</p>
          <p>Hecho con ❤️ en España</p>
        </div>
      </div>
    </footer>
  );
}
