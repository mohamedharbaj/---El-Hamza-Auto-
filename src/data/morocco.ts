export interface CityOption {
  value: string;
  ar: string;
  fr: string;
  en: string;
}

export const MOROCCAN_CITIES: CityOption[] = [
  { value: 'Casablanca', ar: 'الدار البيضاء', fr: 'Casablanca', en: 'Casablanca' },
  { value: 'Rabat', ar: 'الرباط', fr: 'Rabat', en: 'Rabat' },
  { value: 'Marrakech', ar: 'مراكش', fr: 'Marrakech', en: 'Marrakech' },
  { value: 'Tangier', ar: 'طنجة', fr: 'Tanger', en: 'Tangier' },
  { value: 'Agadir', ar: 'أكادير', fr: 'Agadir', en: 'Agadir' },
  { value: 'Fes', ar: 'فاس', fr: 'Fès', en: 'Fes' },
  { value: 'Meknes', ar: 'مكناس', fr: 'Meknès', en: 'Meknes' },
  { value: 'Oujda', ar: 'وجدة', fr: 'Oujda', en: 'Oujda' },
  { value: 'Kenitra', ar: 'القنيطرة', fr: 'Kénitra', en: 'Kenitra' },
  { value: 'Tetouan', ar: 'تطوان', fr: 'Tétouan', en: 'Tetouan' },
  { value: 'Sale', ar: 'سلا', fr: 'Salé', en: 'Sale' },
  { value: 'Temara', ar: 'تمارة', fr: 'Témara', en: 'Temara' },
  { value: 'Mohammedia', ar: 'المحمدية', fr: 'Mohammédia', en: 'Mohammedia' },
  { value: 'El Jadida', ar: 'الجديدة', fr: 'El Jadida', en: 'El Jadida' },
  { value: 'Safi', ar: 'آسفي', fr: 'Safi', en: 'Safi' },
  { value: 'Beni Mellal', ar: 'بني ملال', fr: 'Béni Mellal', en: 'Beni Mellal' },
  { value: 'Nador', ar: 'الناظور', fr: 'Nador', en: 'Nador' },
  { value: 'Settat', ar: 'سطات', fr: 'Settat', en: 'Settat' },
  { value: 'Khouribga', ar: 'خريبكة', fr: 'Khouribga', en: 'Khouribga' },
  { value: 'Laayoune', ar: 'العيون', fr: 'Laâyoune', en: 'Laayoune' },
];

export const CAR_BRANDS_MODELS: Record<string, string[]> = {
  Dacia: ['Logan', 'Sandero', 'Sandero Stepway', 'Duster', 'Dokker', 'Lodgy', 'Jogger', 'Spring'],
  Renault: ['Clio', 'Megane', 'Kangoo', 'Captur', 'Kadjar', 'Austral', 'Arkana', 'Express'],
  Volkswagen: ['Golf', 'Polo', 'Passat', 'Tiguan', 'T-Roc', 'Touareg', 'Caddy', 'Jetta'],
  Peugeot: ['208', '308', '2008', '3008', '5008', '508', 'Partner', 'Rifter'],
  Hyundai: ['i10', 'i20', 'i30', 'Accent', 'Elantra', 'Tucson', 'Santa Fe', 'Kona', 'Creta'],
  'Mercedes-Benz': ['Classe A', 'Classe B', 'Classe C', 'Classe E', 'CLA', 'GLA', 'GLC', 'GLE'],
  BMW: ['Série 1', 'Série 3', 'Série 4', 'Série 5', 'X1', 'X3', 'X5', 'X6'],
  Audi: ['A1', 'A3', 'A4', 'A5', 'A6', 'Q2', 'Q3', 'Q5', 'Q7'],
  Toyota: ['Yaris', 'Corolla', 'C-HR', 'RAV4', 'Hilux', 'Land Cruiser', 'Camry'],
  Citroën: ['C3', 'C4', 'C5 Aircross', 'C-Elysée', 'Berlingo'],
  Ford: ['Fiesta', 'Focus', 'Kuga', 'Puma', 'Ranger', 'Fusion'],
  Kia: ['Picanto', 'Rio', 'Ceed', 'Sportage', 'Sorento', 'Seltos'],
  Fiat: ['500', 'Panda', 'Tipo', 'Doblo', '500X'],
  Nissan: ['Micra', 'Qashqai', 'Juke', 'X-Trail', 'Navara'],
  Opel: ['Corsa', 'Astra', 'Mokka', 'Crossland', 'Grandland'],
  Seat: ['Ibiza', 'Leon', 'Arona', 'Ateca'],
  Skoda: ['Fabia', 'Octavia', 'Superb', 'Kodiaq', 'Kamiq'],
  'Land Rover': ['Range Rover Evoque', 'Range Rover Velar', 'Range Rover Sport', 'Defender'],
  Suzuki: ['Swift', 'Vitara', 'Jimny', 'Baleno'],
  Jeep: ['Renegade', 'Compass', 'Wrangler', 'Grand Cherokee'],
  Other: ['Other Model'],
};

export const CAR_BRANDS = Object.keys(CAR_BRANDS_MODELS);

export const CAR_COLORS = [
  { value: 'White', ar: 'أبيض', fr: 'Blanc', en: 'White' },
  { value: 'Black', ar: 'أسود', fr: 'Noir', en: 'Black' },
  { value: 'Grey', ar: 'رمادي', fr: 'Gris', en: 'Grey' },
  { value: 'Silver', ar: 'فضي', fr: 'Argent', en: 'Silver' },
  { value: 'Blue', ar: 'أزرق', fr: 'Bleu', en: 'Blue' },
  { value: 'Red', ar: 'أحمر', fr: 'Rouge', en: 'Red' },
  { value: 'Brown', ar: 'بني', fr: 'Marron', en: 'Brown' },
  { value: 'Green', ar: 'أخضر', fr: 'Vert', en: 'Green' },
  { value: 'Beige', ar: 'بيج', fr: 'Beige', en: 'Beige' },
];
