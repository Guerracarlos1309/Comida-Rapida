export const BACKGROUND_PRESETS = [
  {
    id: 'navy-electric',
    name: 'Azul Marino Eléctrico',
    description: 'Elegante fondo nocturno azul profundo con acentos modernos.',
    mode: 'dark',
    pageBackground:
      'radial-gradient(circle at 20% 10%, rgba(0, 207, 255, 0.14), transparent 45%), radial-gradient(circle at 85% 25%, rgba(255, 208, 0, 0.08), transparent 40%), linear-gradient(180deg, #0e1628 0%, #09101f 100%)',
    previewStyle:
      'radial-gradient(circle at 25% 20%, rgba(0,207,255,0.45), transparent 55%), linear-gradient(135deg, #0e1628, #131d34)',
    cssVars: {
      '--tavo-navy': '#0e1628',
      '--tavo-navy2': '#131d34',
      '--tavo-navy3': '#1a2545',
      '--tavo-border': '#1e2d54',
    },
  },
  {
    id: 'midnight-ember',
    name: 'Carbón & Brasa',
    description: 'Negro carbón cálido con brillo brasa, ideal para parrillas y burgers.',
    mode: 'dark',
    pageBackground:
      'radial-gradient(circle at 18% 12%, rgba(249, 115, 22, 0.18), transparent 45%), radial-gradient(circle at 82% 28%, rgba(239, 68, 68, 0.12), transparent 42%), linear-gradient(180deg, #0d0b0a 0%, #14100e 100%)',
    previewStyle:
      'radial-gradient(circle at 25% 20%, rgba(249,115,22,0.55), transparent 55%), linear-gradient(135deg, #0d0b0a, #24140d)',
    cssVars: {
      '--tavo-navy': '#0f0d0c',
      '--tavo-navy2': '#191512',
      '--tavo-navy3': '#261f1a',
      '--tavo-border': '#382a20',
    },
  },
  {
    id: 'sunset-bistro',
    name: 'Bistró Vino & Ámbar',
    description: 'Tono vino oscuro sofisticado con matices cálidos dorados.',
    mode: 'dark',
    pageBackground:
      'radial-gradient(circle at 20% 10%, rgba(244, 63, 94, 0.18), transparent 45%), radial-gradient(circle at 80% 20%, rgba(245, 158, 11, 0.14), transparent 45%), linear-gradient(180deg, #1b0d17 0%, #110810 100%)',
    previewStyle:
      'radial-gradient(circle at 25% 20%, rgba(244,63,94,0.5), transparent 55%), linear-gradient(135deg, #1b0d17, #2b1321)',
    cssVars: {
      '--tavo-navy': '#170b14',
      '--tavo-navy2': '#23111d',
      '--tavo-navy3': '#311828',
      '--tavo-border': '#4a233b',
    },
  },
  {
    id: 'emerald-gourmet',
    name: 'Esmeralda Gourmet',
    description: 'Fondo verde bosque profundo, fresco y llamativo para todo menú.',
    mode: 'dark',
    pageBackground:
      'radial-gradient(circle at 18% 12%, rgba(16, 185, 129, 0.18), transparent 45%), radial-gradient(circle at 85% 25%, rgba(245, 158, 11, 0.10), transparent 40%), linear-gradient(180deg, #071914 0%, #05120e 100%)',
    previewStyle:
      'radial-gradient(circle at 25% 20%, rgba(16,185,129,0.55), transparent 55%), linear-gradient(135deg, #071914, #0d2b22)',
    cssVars: {
      '--tavo-navy': '#071914',
      '--tavo-navy2': '#0d261f',
      '--tavo-navy3': '#13352b',
      '--tavo-border': '#1d4d3f',
    },
  },
  {
    id: 'royal-violet',
    name: 'Urbano Neón',
    description: 'Estilo nocturno vibrante violeta y azul para marcas juveniles.',
    mode: 'dark',
    pageBackground:
      'radial-gradient(circle at 20% 10%, rgba(168, 85, 247, 0.2), transparent 45%), radial-gradient(circle at 80% 30%, rgba(56, 189, 248, 0.14), transparent 42%), linear-gradient(180deg, #110c24 0%, #0a0717 100%)',
    previewStyle:
      'radial-gradient(circle at 25% 20%, rgba(168,85,247,0.55), transparent 55%), linear-gradient(135deg, #110c24, #1e1540)',
    cssVars: {
      '--tavo-navy': '#110c24',
      '--tavo-navy2': '#191233',
      '--tavo-navy3': '#241b47',
      '--tavo-border': '#352866',
    },
  },
  {
    id: 'clean-sky',
    name: 'Día Azul Luminoso',
    description: 'Fondo claro nítido con alto contraste para lectura cómoda de día.',
    mode: 'light',
    pageBackground:
      'radial-gradient(circle at 20% 10%, rgba(56, 189, 248, 0.14), transparent 45%), linear-gradient(180deg, #eef4fb 0%, #e3eef9 100%)',
    previewStyle:
      'radial-gradient(circle at 25% 20%, rgba(56,189,248,0.35), transparent 55%), linear-gradient(135deg, #eef4fb, #dbeafe)',
    cssVars: {
      '--tavo-light': '#eef4fb',
      '--tavo-light2': '#ddeaf8',
      '--tavo-light3': '#cfe0f5',
      '--tavo-light-border': '#b8d0eb',
      '--tavo-light-text': '#0a1628',
    },
  },
  {
    id: 'warm-cream',
    name: 'Crema Artesanal',
    description: 'Fondo claro cálido y acogedor, ideal para cafeterías, pizzas y postres.',
    mode: 'light',
    pageBackground:
      'radial-gradient(circle at 80% 10%, rgba(249, 115, 22, 0.12), transparent 45%), linear-gradient(180deg, #fdf8f2 0%, #f6ede2 100%)',
    previewStyle:
      'radial-gradient(circle at 25% 20%, rgba(249,115,22,0.28), transparent 55%), linear-gradient(135deg, #fdf8f2, #f5e6d3)',
    cssVars: {
      '--tavo-light': '#fdf8f2',
      '--tavo-light2': '#f6ede2',
      '--tavo-light3': '#ecdfd0',
      '--tavo-light-border': '#dfd0be',
      '--tavo-light-text': '#1c140d',
    },
  },
];

export function getBackgroundPreset(presetId) {
  return (
    BACKGROUND_PRESETS.find((p) => p.id === presetId) || BACKGROUND_PRESETS[0]
  );
}
