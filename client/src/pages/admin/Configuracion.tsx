import { Settings } from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import { Card, CardContent } from "../../components/ui/card";

export default function AdminConfiguracion() {
  return (
    <AdminLayout title="Configuración">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Configuración</h1>
        <p className="text-muted-foreground text-sm">Ajustes generales de la plataforma</p>
      </div>

      <Card className="shadow-soft border-border/60 max-w-md">
        <CardContent className="py-12 text-center">
          <Settings className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Próximamente</h3>
          <p className="text-muted-foreground text-sm">
            Las opciones de configuración avanzada estarán disponibles en una próxima versión.
          </p>
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
