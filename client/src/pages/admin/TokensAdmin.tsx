import { trpc } from "@/lib/trpc";
import { zodResolver } from "@hookform/resolvers/zod";
import { Coins, Loader2, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import AdminLayout from "../../components/AdminLayout";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";

const addSchema = z.object({
  email: z.string().email("Email inválido"),
  amount: z.coerce.number().min(1, "Mínimo 1 token").max(1000),
  reason: z.string().min(3, "Indica el motivo"),
});

type AddData = z.infer<typeof addSchema>;

export default function AdminTokens() {
  const form = useForm<AddData>({ resolver: zodResolver(addSchema) as any });

  const addTokens = trpc.admin.addTokens.useMutation({
    onSuccess: () => {
      toast.success("Tokens añadidos correctamente.");
      form.reset();
    },
    onError: (err) => toast.error(err.message),
  });

  const onSubmit = (data: AddData) => addTokens.mutate(data);

  return (
    <AdminLayout title="Tokens">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Gestión de tokens</h1>
        <p className="text-muted-foreground text-sm">Añade tokens manualmente a profesionales</p>
      </div>

      <div className="max-w-md">
        <Card className="shadow-soft border-border/60">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Añadir tokens a profesional</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label>Email del profesional</Label>
                <Input type="email" placeholder="profesional@email.com" {...form.register("email")} />
                {form.formState.errors.email && <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Cantidad de tokens</Label>
                <Input type="number" min={1} max={1000} placeholder="10" {...form.register("amount")} />
                {form.formState.errors.amount && <p className="text-xs text-destructive">{form.formState.errors.amount.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Motivo</Label>
                <Input placeholder="Ej: Tokens de bienvenida" {...form.register("reason")} />
                {form.formState.errors.reason && <p className="text-xs text-destructive">{form.formState.errors.reason.message}</p>}
              </div>
              <Button type="submit" disabled={addTokens.isPending} className="w-full shadow-brand">
                {addTokens.isPending ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Añadiendo...</>
                ) : (
                  <><Plus className="mr-2 h-4 w-4" /> Añadir tokens</>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="shadow-soft border-border/60 mt-4">
          <CardContent className="p-5">
            <h3 className="font-semibold mb-3 text-sm">Notas de uso</h3>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>• Los tokens se añaden al saldo del profesional de forma inmediata.</li>
              <li>• El profesional recibirá una notificación con el motivo indicado.</li>
              <li>• Cada lead cuesta 3 tokens al profesional para desbloquearlo.</li>
              <li>• Los tokens no tienen fecha de caducidad.</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
