import translations from './noteTranslations.ko.json';
import seasonalPerfumes from './perfumes.json';
import { familyLabel } from './fragranceFamilies.js';

export const normalizeNote = value => value.normalize('NFC').replace(/[\u200b-\u200d\ufeff]/gu, '').trim().toLowerCase();

export function koreanNotes(notes = '') {
  if (!notes.trim()) return '';
  return notes.split(/,\s*/).filter(Boolean).map(note => {
    if (!/[a-z]/iu.test(note)) return note.trim();
    return translations[normalizeNote(note)] || '향 정보 확인 중';
  }).join(', ');
}

// 카드·상세·비교에서 같은 한국어 표시를 사용하며 공식 원문 데이터는 보존합니다.
export function localizePerfume(perfume) {
  const seasonal = seasonalPerfumes.find(item => item.id === perfume.id);
  const usesLegacyNotes = !perfume.notes?.trim() && Boolean(seasonal?.notes?.trim());
  const notes = koreanNotes(perfume.notes?.trim() ? perfume.notes : seasonal?.notes);
  const families = (perfume.family || []).map(familyLabel);
  const originalIntro = seasonal?.description;
  const description = originalIntro || (!/[a-z]/iu.test(perfume.description || '') && perfume.description) ||
    (notes ? `주요 향은 ${notes}입니다.${families.length ? ` ${families.slice(0,3).join(' · ')} 계열의 향수입니다.` : ''}` : '공식 향수 컬렉션에 수록된 제품입니다. 주요 향은 브랜드의 제품 안내에서 확인해 주세요.');
  return { ...perfume, notes, usesLegacyNotes, description, label: families.slice(0,3).join(' · ') || '향수' };
}
