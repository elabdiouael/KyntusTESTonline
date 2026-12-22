import type { Tier } from '@/config/exam';

export interface SolidFace {
  readonly points: string;
  /** Éclairement de la face, de 0 (ombre) à 1 (pleine lumière). */
  readonly light: number;
}

/**
 * Projections orthographiques des cinq solides de Platon dans une boîte de 48 × 48.
 * Ils servent de pictogrammes aux paliers : le nombre de faces croît avec la difficulté.
 */
export const SOLID_FACES: Readonly<Record<Tier['solid'], readonly SolidFace[]>> = {
  tetrahedron: [
    { points: '2.0,39.0 38.3,45.5 28.8,2.5', light: 0.89 },
    { points: '38.3,45.5 46.0,35.4 28.8,2.5', light: 0.47 },
  ],
  cube: [
    { points: '22.7,22.4 4.5,11.5 4.5,35.1 22.7,46.0', light: 0.67 },
    { points: '43.5,12.9 25.3,2.0 4.5,11.5 22.7,22.4', light: 0.95 },
    { points: '43.5,12.9 22.7,22.4 22.7,46.0 43.5,36.5', light: 0.38 },
  ],
  octahedron: [
    { points: '45.3,19.7 22.7,2.0 33.5,30.7', light: 0.65 },
    { points: '45.3,19.7 33.5,30.7 25.3,46.0', light: 0.13 },
    { points: '2.7,28.3 25.3,46.0 33.5,30.7', light: 0.38 },
    { points: '2.7,28.3 33.5,30.7 22.7,2.0', light: 0.9 },
  ],
  dodecahedron: [
    { points: '14.7,6.0 15.3,17.7 30.3,21.9 39.1,12.8 29.4,3.0', light: 0.92 },
    { points: '2.0,25.9 8.9,35.2 18.6,45.0 17.6,41.8 7.4,30.0', light: 0.43 },
    { points: '14.7,6.0 6.5,11.0 2.0,25.9 7.4,30.0 15.3,17.7', light: 0.91 },
    { points: '15.3,17.7 7.4,30.0 17.6,41.8 31.8,36.8 30.3,21.9', light: 0.66 },
    { points: '39.1,12.8 30.3,21.9 31.8,36.8 41.5,37.0 46.0,22.1', light: 0.45 },
    { points: '31.8,36.8 17.6,41.8 18.6,45.0 33.3,42.0 41.5,37.0', light: 0.15 },
  ],
  icosahedron: [
    { points: '10.5,6.9 7.4,30.3 27.4,18.1', light: 0.92 },
    { points: '10.5,6.9 27.4,18.1 34.4,3.5', light: 0.95 },
    { points: '10.5,6.9 2.0,23.3 7.4,30.3', light: 0.85 },
    { points: '34.4,3.5 27.4,18.1 46.0,24.7', light: 0.69 },
    { points: '27.4,18.1 7.4,30.3 29.3,41.4', light: 0.65 },
    { points: '7.4,30.3 2.0,23.3 13.6,44.5', light: 0.53 },
    { points: '37.5,41.1 46.0,24.7 29.3,41.4', light: 0.17 },
    { points: '37.5,41.1 29.3,41.4 13.6,44.5', light: 0.11 },
    { points: '29.3,41.4 46.0,24.7 27.4,18.1', light: 0.51 },
    { points: '13.6,44.5 29.3,41.4 7.4,30.3', light: 0.4 },
  ],
};
