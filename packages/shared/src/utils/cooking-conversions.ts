/**
 * Utilitários para conversão de medidas culinárias caseiras (xícaras, colheres)
 * em medidas padronizadas (ml e g), com suporte a presets de densidade.
 * 100% puro, sem dependências externas e offline-first.
 */

export type CookingVolumeUnit = 'cup' | 'tbsp' | 'tsp' | 'ml';
export type CookingMassUnit = 'g';
export type CookingUnit = CookingVolumeUnit | CookingMassUnit;

/**
 * Equivalência de volume em mililitros (ml) para cada medida caseira padrão.
 * Padrão culinário brasileiro e internacional:
 * 1 xícara = 240 ml
 * 1 colher de sopa (tbsp) = 15 ml
 * 1 colher de chá (tsp) = 5 ml
 */
export const VOLUME_IN_ML: Record<CookingVolumeUnit, number> = {
  ml: 1,
  cup: 240,
  tbsp: 15,
  tsp: 5,
};

/**
 * Presets de ingredientes com suas respectivas densidades (gramas por 1 ml).
 * Permite calcular a equivalência exata de volume para massa (g).
 */
export interface IngredientDensityPreset {
  id: string;
  name: string;
  category: 'liquids' | 'flours' | 'sugars' | 'grains' | 'fats' | 'others';
  /** Densidade em gramas por mililitro (g / ml) */
  gramsPerMl: number;
}

export const INGREDIENT_PRESETS: IngredientDensityPreset[] = [
  {
    id: 'liquid_water',
    name: 'Água / Leite / Sucos (Líquidos gerais)',
    category: 'liquids',
    gramsPerMl: 1.0, // 240ml = 240g
  },
  {
    id: 'flour_wheat',
    name: 'Farinha de trigo',
    category: 'flours',
    gramsPerMl: 0.5, // 240ml = 120g | 15ml = 7.5g
  },
  {
    id: 'sugar_white',
    name: 'Açúcar refinado / cristal',
    category: 'sugars',
    gramsPerMl: 200 / 240, // 240ml = 200g | 15ml = 12.5g
  },
  {
    id: 'sugar_brown',
    name: 'Açúcar mascavo (compactado)',
    category: 'sugars',
    gramsPerMl: 150 / 240, // 240ml = 150g | 15ml = 9.375g
  },
  {
    id: 'oats_rolled',
    name: 'Aveia em flocos',
    category: 'grains',
    gramsPerMl: 90 / 240, // 240ml = 90g | 15ml = 5.625g
  },
  {
    id: 'butter_oil',
    name: 'Manteiga / Margarina / Óleo',
    category: 'fats',
    gramsPerMl: 200 / 240, // 240ml = 200g | 15ml = 12.5g
  },
  {
    id: 'rice_raw',
    name: 'Arroz cru',
    category: 'grains',
    gramsPerMl: 200 / 240, // 240ml = 200g
  },
  {
    id: 'cornstarch',
    name: 'Amido de milho (Maizena)',
    category: 'flours',
    gramsPerMl: 100 / 240, // 240ml = 100g | 15ml = 6.25g
  },
  {
    id: 'cocoa_powder',
    name: 'Cacau / Chocolate em pó',
    category: 'others',
    gramsPerMl: 100 / 240, // 240ml = 100g
  },
];

export interface ConvertCookingUnitParams {
  amount: number;
  fromUnit: CookingUnit;
  toUnit: CookingUnit;
  ingredientPresetId?: string | null;
}

export interface ConvertCookingUnitResult {
  convertedAmount: number;
  fromUnit: CookingUnit;
  toUnit: CookingUnit;
  formulaDescription: string;
}

/**
 * Converte uma quantidade entre unidades de medidas culinárias.
 * Se a conversão for de/para gramas (g), utiliza o preset de densidade selecionado
 * (ou padrão de líquidos 1g = 1ml se nenhum preset for informado).
 */
export function convertCookingUnit({
  amount,
  fromUnit,
  toUnit,
  ingredientPresetId,
}: ConvertCookingUnitParams): ConvertCookingUnitResult {
  if (amount < 0 || isNaN(amount)) {
    return {
      convertedAmount: 0,
      fromUnit,
      toUnit,
      formulaDescription: 'Quantidade inválida',
    };
  }

  // 1. Identificar densidade
  const preset = INGREDIENT_PRESETS.find((p) => p.id === ingredientPresetId) ?? {
    id: 'default',
    name: 'Padrão (1ml = 1g)',
    category: 'liquids' as const,
    gramsPerMl: 1.0,
  };

  // 2. Normalizar origem para mililitros (ml)
  let amountInMl: number;
  if (fromUnit === 'g') {
    // massa -> volume: ml = g / densidade
    amountInMl = amount / preset.gramsPerMl;
  } else {
    // volume -> ml
    amountInMl = amount * VOLUME_IN_ML[fromUnit];
  }

  // 3. Converter de mililitros (ml) para unidade de destino
  let resultAmount: number;
  if (toUnit === 'g') {
    // volume -> massa: g = ml * densidade
    resultAmount = amountInMl * preset.gramsPerMl;
  } else {
    // volume -> volume
    resultAmount = amountInMl / VOLUME_IN_ML[toUnit];
  }

  // Arredonda para até 2 casas decimais amigáveis
  const rounded = Math.round((resultAmount + Number.EPSILON) * 100) / 100;

  // Monta descrição da fórmula explicativa
  let formulaDescription = '';
  if (fromUnit === toUnit) {
    formulaDescription = `${amount} ${fromUnit} = ${rounded} ${toUnit}`;
  } else if (fromUnit === 'g' || toUnit === 'g') {
    formulaDescription = `${amount} ${fromUnit} ≈ ${rounded} ${toUnit} (${preset.name})`;
  } else {
    formulaDescription = `${amount} ${fromUnit} = ${rounded} ${toUnit}`;
  }

  return {
    convertedAmount: rounded,
    fromUnit,
    toUnit,
    formulaDescription,
  };
}
