import { trpc } from "@/lib/trpc";
import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import { Link, useParams } from "wouter";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";

export default function CategoryDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading, error } = trpc.categories.getBySlug.useQuery({ slug: slug ?? "" }, { enabled: !!slug });

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="h-8 w-48 bg-secondary rounded-lg animate-pulse mx-auto mb-3" />
            <div className="h-4 w-64 bg-secondary rounded animate-pulse mx-auto" />
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-2">Categoría no encontrada</h1>
            <p className="text-muted-foreground mb-6">La categoría que buscas no existe.</p>
            <Button asChild><Link href="/categorias">Ver todas las categorías</Link></Button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const { category, subcategories } = data;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      {/* Breadcrumb + Header */}
      <section className="hero-bg py-10 md:py-14">
        <div className="container">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
            <Link href="/" className="hover:text-foreground transition-colors">Inicio</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/categorias" className="hover:text-foreground transition-colors">Categorías</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-foreground font-medium">{category.name}</span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                {category.name}
              </h1>
              {category.description && (
                <p className="text-muted-foreground text-lg max-w-xl">{category.description}</p>
              )}
            </div>
            <Button size="lg" asChild className="shadow-brand shrink-0">
              <Link href={`/solicitar?categoria=${category.id}`}>
                Solicitar {category.name}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Subcategories */}
      <section className="py-12 md:py-16 flex-1">
        <div className="container">
          <h2 className="text-xl font-semibold mb-6">Servicios disponibles</h2>

          {subcategories.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p>No hay subcategorías disponibles aún.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-12">
              {subcategories.map(sub => (
                <Link key={sub.id} href={`/solicitar?categoria=${category.id}&subcategoria=${sub.id}`}>
                  <Card className="cursor-pointer shadow-soft border-border/60 hover:border-primary/40 hover:shadow-md transition-all group">
                    <CardContent className="p-5 flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold group-hover:text-primary transition-colors">{sub.name}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">{category.name}</p>
                      </div>
                      <div className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}

          {/* Back link */}
          <Button variant="ghost" asChild className="text-muted-foreground">
            <Link href="/categorias">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver a categorías
            </Link>
          </Button>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 bg-secondary/40">
        <div className="container text-center">
          <Badge variant="outline" className="mb-3 text-primary border-primary/30">¿Listo?</Badge>
          <h2 className="text-2xl font-bold mb-3" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Solicita tu {category.name} ahora
          </h2>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            Describe lo que necesitas y recibe contacto de profesionales en tu zona.
          </p>
          <Button size="lg" asChild className="shadow-brand">
            <Link href={`/solicitar?categoria=${category.id}`}>
              Hacer solicitud gratis
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      <Footer />
    </div>
  );
}
