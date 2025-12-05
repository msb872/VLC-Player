export interface Track {
  id: string;
  file: File;
  name: string;
  url: string;
  type: string;
  duration?: number;
}

export interface EqualizerBand {
  frequency: number;
  gain: number; // -12 to 12 dB
  label: string;
}

export interface AIAnalysis {
  text: string;
  loading: boolean;
  error: string | null;
}
