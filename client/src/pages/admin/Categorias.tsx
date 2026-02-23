import { trpc } from "@/lib/trpc";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, ChevronRight, Loader2, Plus, Tag, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import AdminLayout from "../../components/AdminLayout";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";

const catSchema = z.object({
  name: z.string().min(2, "Mínimo 2 caracteres"),
  slug: z.string().min(2, "Mínimo 2 caracteres").regex(/^[a-z0-9-]+$/, "Solo letras minúsculas, números y guiones"),
  description: z.string().optional(),
});

const subSchema = z.object({
  name: z.string().min(2, "Mínimo 2 caracteres"),
  categoryId: z.number(),
  slug: z.string().optional(),
});

type CatData = z.infer<typeof catSchema>;
type SubData = z.infer<typeof subSchema>;

export default function AdminCategorias() {
  const utils = trpc.useUtils();
  const [expandedCat, setExpandedCat] = useState<number | null>(null);
  const [showCatDialog, setShowCatDialog] = useState(false);
  const [showSubDialog, setShowSubDialog] = useState<number | null>(null);

  const { data: categories, isLoading } = trpc.categories.list.useQuery();
  const { data: allSubcats } = trpc.categories.allSubcategories.useQuery();

  const catForm = useForm<CatData>({ resolver: zodResolver(catSchema) });
  const subForm = useForm<SubData>({ resolver: zodResolver(subSchema) });

  const createCat = trpc.categories.create.useMutation({
    onSuccess: () => { toast.success("Categoría creada."); utils.categories.list.invalidate(); setShowCatDialog(false); catForm.reset(); },
    onError: (err) => toast.error(err.message),
  });

  const deleteCat = trpc.categories.delete.useMutation({
    onSuccess: () => { toast.success("Categoría eliminada."); utils.categories.list.invalidate(); },
    onError: (err) => toast.error(err.message),
  });

  const createSub = trpc.categories.createSubcategory.useMutation({
    onSuccess: () => { toast.success("Subcategoría creada."); utils.categories.allSubcategories.invalidate(); setShowSubDialog(null); subForm.reset(); },
    onError: (err) => toast.error(err.message),
  });

  const deleteSub = trpc.categories.deleteSubcategory.useMutation({
    onSuccess: () => { toast.success("Subcategoría eliminada."); utils.categories.allSubcategories.invalidate(); },
    onError: (err) => toast.error(err.message),
  });

  const onCreateCat = (data: CatData) => createCat.mutate(data);
  const onCreateSub = (data: SubData) => {
    const slug = data.slug || data.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    createSub.mutate({ ...data, slug });
  };

  return (
    <AdminLayout title="Categorías">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Categorías</h1>
          <p className="text-muted-foreground text-sm">Gestiona las categorías y subcategorías de servicios</p>
        </div>
        <Button onClick={() => setShowCatDialog(true)} className="shadow-brand">
          <Plus className="h-4 w-4 mr-2" />
          Nueva categoría
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-16 rounded-xl bg-secondary animate-pulse" />)}
        </div>
      ) : (
        <div className="space-y-3">
          {categories?.map(cat => {
            const subcats = allSubcats?.filter(s => s.categoryId === cat.id) ?? [];
            const isExpanded = expandedCat === cat.id;
            return (
              <Card key={cat.id} className="shadow-soft border-border/60">
                <CardContent className="p-0">
                  <div
                    className="flex items-center gap-3 p-4 cursor-pointer hover:bg-secondary/40 transition-colors rounded-xl"
                    onClick={() => setExpandedCat(isExpanded ? null : cat.id)}
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Tag className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{cat.name}</span>
                        <Badge variant="outline" className="text-[10px]">{cat.slug}</Badge>
                        <Badge variant="outline" className="text-[10px]">{subcats.length} subcats</Badge>
                      </div>
                      {cat.description && <p className="text-xs text-muted-foreground truncate">{cat.description}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={e => { e.stopPropagation(); setShowSubDialog(cat.id); subForm.setValue("categoryId", cat.id); }}
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Subcat
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={e => { e.stopPropagation(); if (confirm(`¿Eliminar "${cat.name}"?`)) deleteCat.mutate({ id: cat.id }); }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                      {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                    </div>
                  </div>

                  {isExpanded && subcats.length > 0 && (
                    <div className="px-4 pb-4 space-y-2 border-t border-border/60 pt-3">
                      {subcats.map(sub => (
                        <div key={sub.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/40 border border-border/60">
                          <span className="text-sm font-medium">{sub.name}</span>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => { if (confirm(`¿Eliminar "${sub.name}"?`)) deleteSub.mutate({ id: sub.id }); }}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create category dialog */}
      <Dialog open={showCatDialog} onOpenChange={setShowCatDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Nueva categoría</DialogTitle>
          </DialogHeader>
          <form onSubmit={catForm.handleSubmit(onCreateCat)} className="space-y-4">
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input placeholder="Ej: Fontanería" {...catForm.register("name")} />
              {catForm.formState.errors.name && <p className="text-xs text-destructive">{catForm.formState.errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Slug</Label>
              <Input placeholder="Ej: fontaneria" {...catForm.register("slug")} />
              {catForm.formState.errors.slug && <p className="text-xs text-destructive">{catForm.formState.errors.slug.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Descripción (opcional)</Label>
              <Textarea placeholder="Descripción breve..." rows={2} {...catForm.register("description")} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowCatDialog(false)}>Cancelar</Button>
              <Button type="submit" disabled={createCat.isPending} className="shadow-brand">
                {createCat.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Crear"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create subcategory dialog */}
      <Dialog open={!!showSubDialog} onOpenChange={() => setShowSubDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Nueva subcategoría</DialogTitle>
          </DialogHeader>
          <form onSubmit={subForm.handleSubmit(onCreateSub)} className="space-y-4">
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input placeholder="Ej: Reparación de tuberías" {...subForm.register("name")} />
              {subForm.formState.errors.name && <p className="text-xs text-destructive">{subForm.formState.errors.name.message}</p>}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowSubDialog(null)}>Cancelar</Button>
              <Button type="submit" disabled={createSub.isPending} className="shadow-brand">
                {createSub.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Crear"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
