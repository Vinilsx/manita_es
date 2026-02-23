import { trpc } from "@/lib/trpc";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2, MapPin, Save, Search, Tag } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import ProLayout from "../../components/ProLayout";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";

const profileSchema = z.object({
  bio: z.string().max(500, "Máximo 500 caracteres").optional(),
  phone: z.string().max(30).optional(),
});

type ProfileData = z.infer<typeof profileSchema>;

export default function ProPerfil() {
  const utils = trpc.useUtils();
  const [selectedSubcats, setSelectedSubcats] = useState<number[]>([]);
  const [selectedCities, setSelectedCities] = useState<number[]>([]);
  const [citySearch, setCitySearch] = useState("");

  const { data: profileData, isLoading } = trpc.provider.getProfile.useQuery();
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: allSubcats } = trpc.categories.allSubcategories.useQuery();
  const { data: cities } = trpc.cities.search.useQuery({ query: citySearch }, { enabled: citySearch.length >= 2 });
  const { data: allCities } = trpc.cities.list.useQuery();

  const form = useForm<ProfileData>({ resolver: zodResolver(profileSchema) });

  const updateMutation = trpc.provider.updateProfile.useMutation({
    onSuccess: () => {
      toast.success("Perfil actualizado correctamente.");
      utils.provider.getProfile.invalidate();
      utils.tokens.balance.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  // Initialize form with existing data
  useEffect(() => {
    if (profileData) {
      form.reset({
        bio: profileData.profile.bio ?? "",
        phone: profileData.profile.phone ?? "",
      });
      setSelectedSubcats(profileData.subcategoryIds);
      setSelectedCities(profileData.cityIds);
    }
  }, [profileData]);

  const toggleSubcat = (id: number) => {
    setSelectedSubcats(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const toggleCity = (id: number) => {
    setSelectedCities(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const onSubmit = (data: ProfileData) => {
    updateMutation.mutate({
      ...data,
      subcategoryIds: selectedSubcats,
      cityIds: selectedCities,
    });
  };

  const selectedCityObjects = allCities?.filter(c => selectedCities.includes(c.id)) ?? [];

  if (isLoading) {
    return (
      <ProLayout title="Mi perfil">
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-32 rounded-2xl bg-secondary animate-pulse" />)}
        </div>
      </ProLayout>
    );
  }

  return (
    <ProLayout title="Mi perfil">
      <div className="max-w-2xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Mi perfil</h1>
          <p className="text-muted-foreground text-sm">Configura tus servicios y zonas de trabajo para recibir leads relevantes</p>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic info */}
          <Card className="shadow-soft border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Información básica</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="bio" className="font-semibold">Descripción profesional</Label>
                <Textarea
                  id="bio"
                  placeholder="Cuéntanos sobre tu experiencia, especialidades y por qué los clientes deberían elegirte..."
                  rows={4}
                  {...form.register("bio")}
                />
                <p className="text-xs text-muted-foreground">
                  {form.watch("bio")?.length ?? 0}/500 caracteres
                </p>
                {form.formState.errors.bio && <p className="text-xs text-destructive">{form.formState.errors.bio.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone" className="font-semibold">Teléfono de contacto</Label>
                <Input id="phone" type="tel" placeholder="+34 600 000 000" {...form.register("phone")} />
              </div>
            </CardContent>
          </Card>

          {/* Categories */}
          <Card className="shadow-soft border-border/60">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">Servicios que ofreces</CardTitle>
              </div>
              <p className="text-xs text-muted-foreground">Solo recibirás leads de las categorías seleccionadas</p>
            </CardHeader>
            <CardContent>
              {categories?.map(cat => {
                const catSubcats = allSubcats?.filter(s => s.categoryId === cat.id) ?? [];
                if (catSubcats.length === 0) return null;
                return (
                  <div key={cat.id} className="mb-4 last:mb-0">
                    <h4 className="text-sm font-semibold mb-2 text-muted-foreground">{cat.name}</h4>
                    <div className="flex flex-wrap gap-2">
                      {catSubcats.map(sub => {
                        const selected = selectedSubcats.includes(sub.id);
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => toggleSubcat(sub.id)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${selected ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-primary/40 hover:bg-secondary"}`}
                          >
                            {selected && <Check className="h-3 w-3" />}
                            {sub.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              {selectedSubcats.length > 0 && (
                <p className="text-xs text-primary mt-3">{selectedSubcats.length} servicio(s) seleccionado(s)</p>
              )}
            </CardContent>
          </Card>

          {/* Cities */}
          <Card className="shadow-soft border-border/60">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">Ciudades donde trabajas</CardTitle>
              </div>
              <p className="text-xs text-muted-foreground">Solo recibirás leads de las ciudades seleccionadas</p>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar ciudad..."
                  value={citySearch}
                  onChange={e => setCitySearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              {/* Search results */}
              {citySearch.length >= 2 && cities && cities.length > 0 && (
                <div className="border border-border rounded-xl overflow-hidden shadow-soft max-h-48 overflow-y-auto">
                  {cities.map(city => (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => { toggleCity(city.id); setCitySearch(""); }}
                      className="w-full text-left px-4 py-2.5 hover:bg-secondary flex items-center justify-between border-b border-border/60 last:border-0 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-sm">{city.name}</span>
                        <span className="text-xs text-muted-foreground">{city.province}</span>
                      </div>
                      {selectedCities.includes(city.id) && <Check className="h-4 w-4 text-primary" />}
                    </button>
                  ))}
                </div>
              )}

              {/* Selected cities */}
              {selectedCityObjects.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {selectedCityObjects.map(city => (
                    <Badge
                      key={city.id}
                      variant="outline"
                      className="text-xs cursor-pointer hover:bg-destructive/10 hover:border-destructive/40 transition-colors"
                      onClick={() => toggleCity(city.id)}
                    >
                      <MapPin className="h-3 w-3 mr-1" />
                      {city.name}
                      <span className="ml-1 text-muted-foreground">×</span>
                    </Badge>
                  ))}
                </div>
              )}

              {selectedCities.length === 0 && (
                <p className="text-xs text-muted-foreground">Busca y selecciona las ciudades donde ofreces tus servicios.</p>
              )}
            </CardContent>
          </Card>

          {/* Save button */}
          <Button type="submit" disabled={updateMutation.isPending} className="w-full shadow-brand">
            {updateMutation.isPending ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</>
            ) : (
              <><Save className="mr-2 h-4 w-4" /> Guardar cambios</>
            )}
          </Button>
        </form>
      </div>
    </ProLayout>
  );
}
