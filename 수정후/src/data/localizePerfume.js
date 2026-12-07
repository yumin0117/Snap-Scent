import translations from './noteTranslations.ko.json';
import seasonalPerfumes from './perfumes.json';
import { familyLabel } from './fragranceFamilies.js';
import descriptions from './noteDescriptions.ko.json';
import { productDisplayName } from './productNames.js';

export const normalizeNote = value => value.normalize('NFC').replace(/[\u200b-\u200d\ufeff]/gu, '').trim().toLowerCase();

export function koreanNotes(notes = '') {
  if (!notes.trim()) return '';
  return notes.split(/,\s*/).filter(Boolean).map(note => {
    if (!/[a-z]/iu.test(note)) return note.trim();
    return translations[normalizeNote(note)] || '향 정보 확인 중';
  }).join(', ');
}

export function readableNotes(notes = '') {
  return notes.split(/,\s*/).filter(Boolean).map(note=>({
    name:(translations[normalizeNote(note)] || note).replace(/\s*(?:앱솔루트|에센스|어코드|레지노이드|익스트랙트|인퓨전|오일|하트|이산화탄소)$/u,'').trim(),
    description:descriptions[normalizeNote(note)] || '',
  }));
}
export function localizePerfume(perfume) {
  const seasonal = seasonalPerfumes.find(item => item.id === perfume.id);
  const usesLegacyNotes = !perfume.notes?.trim() && Boolean(seasonal?.notes?.trim());
  const noteDetails = readableNotes(perfume.notes?.trim() ? perfume.notes : seasonal?.notes);
  const notes = noteDetails.map(note=>note.name).join(', ');
  const families = (perfume.family || []).map(familyLabel);
  const impressions=[...new Set(noteDetails.map(note=>note.description))].slice(0,3);
  const description = impressions.length>1 ? `${impressions.join(', ')}이 함께 느껴지는 방향이에요.` : impressions.length ? `${impressions[0]}을 중심으로 느껴볼 수 있어요.` : '공식 향수 컬렉션에 수록된 제품입니다. 주요 향은 브랜드의 제품 안내에서 확인해 주세요.';
  const easyNotes=noteDetails.map(note=>`${note.name}: ${note.description}`).join('\n');
  const name=productDisplayName(perfume);
  return { ...perfume, name, officialName:name!==perfume.name ? perfume.name : undefined, notes, noteDetails, easyNotes, usesLegacyNotes, description, label: families.slice(0,3).join(' · ') || '향수' };
}
