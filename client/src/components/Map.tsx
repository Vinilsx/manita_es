import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface CitySelectProps {
  onCitySelect: (city: { id: number; name: string; lat: number; lng: number }) => void;
}

const SPANISH_CITIES = [
  { id: 1, name: "Madrid", lat: 40.4168, lng: -3.7038 },
  { id: 2, name: "Barcelona", lat: 41.3851, lng: 2.1734 },
  { id: 3, name: "Valencia", lat: 39.4699, lng: -0.3763 },
  { id: 4, name: "Sevilla", lat: 37.3891, lng: -5.9845 },
  { id: 5, name: "Bilbao", lat: 43.2627, lng: -2.9253 },
  { id: 6, name: "Zaragoza", lat: 41.6488, lng: -0.8891 },
  { id: 7, name: "Málaga", lat: 36.7213, lng: -4.4214 },
  { id: 8, name: "Murcia", lat: 37.9922, lng: -1.1307 },
  { id: 9, name: "Palma", lat: 39.5696, lng: 2.6502 },
  { id: 10, name: "Las Palmas", lat: 28.0469, lng: -15.5964 },
];

export function MapView({ onCitySelect }: CitySelectProps) {
  const [selectedCity, setSelectedCity] = useState<string>("");

  useEffect(() => {
    if (selectedCity) {
      const city = SPANISH_CITIES.find((c) => c.id.toString() === selectedCity);
      if (city) {
        onCitySelect(city);
      }
    }
  }, [selectedCity, onCitySelect]);

  return (
    <div className="w-full space-y-4">
      <div className="rounded-lg border border-border bg-card p-4">
        <label className="block text-sm font-medium mb-2">Seleccionar ciudad</label>
        <Select value={selectedCity} onValueChange={setSelectedCity}>
          <SelectTrigger>
            <SelectValue placeholder="Elige una ciudad..." />
          </SelectTrigger>
          <SelectContent>
            {SPANISH_CITIES.map((city) => (
              <SelectItem key={city.id} value={city.id.toString()}>
                {city.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {selectedCity && (
        <div className="text-sm text-muted-foreground">
          Ubicación seleccionada: {SPANISH_CITIES.find((c) => c.id.toString() === selectedCity)?.name}
        </div>
      )}
    </div>
  );
}

export default MapView;
