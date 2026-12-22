import { EXAM_CONFIG } from '@/config/exam';
import { SolidGlyph } from './SolidGlyph';
import styles from './Wordmark.module.css';

export function Wordmark() {
  return (
    <span className={styles.mark} data-morph="">
      <SolidGlyph solid="icosahedron" size={26} />
      {EXAM_CONFIG.brand}
    </span>
  );
}
