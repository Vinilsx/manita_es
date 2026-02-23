import { trpc } from "@/lib/trpc";
import { ArrowRight, Brush, Hand, Leaf, Monitor, Scissors, Sparkles, Star, Truck, Wrench, Zap } from "lucide-react";
import { Link } from "wouter";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { Button } from "../components/ui/button";

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  limpieza: <Sparkles className="h-7 w-7" />,
  "reparaciones-manitas": <Wrench className="h-7 w-7" />,
  mudanzas: <Truck className="h-7 w-7" />,
  jardineria: <Leaf className="h-7 w-7" />,
  pintura: <Brush className="h-7 w-7" />,
  climatizacion: <Zap className="h-7 w-7" />,
  informatica: <Monitor className="h-7 w-7" />,
  clases: <Star className="h-7 w-7" />,
  belleza: <Scissors className="h-7 w-7" />,
  mascotas: <Hand className="h-7 w-7" />,
};

const CATEGORY_COLORS = [
  { bg: "bg-orange-50", icon: "text-orange-500", border: "border-orange-100", hover: "hover:bg-orange-100" },
  { bg: "bg-blue-50", icon: "text-blue-500", border: "border-blue-100", hover: "hover:bg-blue-100" },
  { bg: "bg-green-50", icon: "text-green-500", border: "border-green-100", hover: "hover:bg-green-100" },
  { bg: "bg-purple-50", icon: "text-purple-500", border: "border-purple-100", hover: "hover:bg-purple-100" },
  { bg: "bg-pink-50", icon: "text-pink-500", border: "border-pink-100", hover: "hover:bg-pink-100" },
  { bg: "bg-yellow-50", icon: "text-yellow-500", border: "border-yellow-100", hover: "hover:bg-yellow-100" },
  { bg: "bg-teal-50", icon: "text-teal-500", border: "border-teal-100", hover: "hover:bg-teal-100" },
  { bg: "bg-red-50", icon: "text-red-500", border: "border-red-100", hover: "hover:bg-red-100" },
  { bg: "bg-indigo-50", icon: "text-indigo-500", border: "border-indigo-100", hover: "hover:bg-indigo-100" },
  { bg: "bg-cyan-50", icon: "text-cyan-500", border: "border-cyan-100", hover: "hover:bg-cyan-100" },
];

export default function Categories() {
  const { data: categories, isLoading } = trpc.categories.list.useQuery();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      {/* Header */}
      <section className="hero-bg py-12 md:py-16">
        <div className="container text-center">
          <h1 className="text-3xl md:text-4xl font-bold mb-3" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Todas las categorías
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Encuentra el profesional que necesitas entre nuestras categorías de servicios
          </p>
        </div>
      </section>

      {/* Grid */}
      <section className="py-12 md:py-16 flex-1">
        <div className="container">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-40 rounded-2xl bg-secondary animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {categories?.map((cat, i) => {
                const colors = CATEGORY_COLORS[i % CATEGORY_COLORS.length];
                return (
                  <Link key={cat.id} href={`/categorias/${cat.slug}`}>
                    <div className={`category-card cursor-pointer rounded-2xl border p-6 flex flex-col gap-4 ${colors.bg} ${colors.border} ${colors.hover} transition-colors`}>
                      <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm ${colors.icon}`}>
                        {CATEGORY_ICONS[cat.slug] ?? <Wrench className="h-7 w-7" />}
                      </div>
                      <div>
                        <h3 className="font-semibold text-base mb-1">{cat.name}</h3>
                        {cat.description && (
                          <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{cat.description}</p>
                        )}
                      </div>
                      <div className={`flex items-center gap-1 text-xs font-medium ${colors.icon}`}>
                        Ver servicios <ArrowRight className="h-3 w-3" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* CTA */}
          <div className="mt-16 text-center bg-secondary/50 rounded-3xl p-10 border border-border/60">
            <h2 className="text-2xl font-bold mb-3" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              ¿No encuentras lo que buscas?
            </h2>
            <p className="text-muted-foreground mb-6">
              Cuéntanos qué necesitas y encontraremos al profesional adecuado para ti.
            </p>
            <Button size="lg" asChild className="shadow-brand">
              <Link href="/solicitar">
                Hacer una solicitud personalizada
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
