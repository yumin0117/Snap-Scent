export const MAX_HISTORY = 120;

export function fragranceGroup(perfume) {
  return `${perfume.brand || ''} ${perfume.name || perfume.id}`.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/eau de parfum|eau de toilette|eau de cologne|absolu de parfum|extrait de parfum|absolu|extrait|parfum|cologne|intense|\bedp\b|\bedt\b/g,'').replace(/[^a-z0-9]/g,'');
}

export function parsePreviousIds(value) {
  if (value === undefined || value === '') return [];
  if (typeof value !== 'string' || value.length > 20000) throw new Error('INVALID_HISTORY');
  let ids;
  try { ids = JSON.parse(value); } catch { throw new Error('INVALID_HISTORY'); }
  if (!Array.isArray(ids) || ids.length > MAX_HISTORY || ids.some(id => typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,139}$/.test(id))) throw new Error('INVALID_HISTORY');
  return [...new Set(ids)];
}

// 재추천에서 이미 보여준 제품을 서버 후보 단계부터 제외합니다.
export function selectCandidates(catalog, previousIds = []) {
  const previous = new Set(previousIds);
  const previousGroups = new Set(catalog.filter(p => previous.has(p.id)).map(fragranceGroup));
  const fresh = catalog.filter(p => !previous.has(p.id) && !previousGroups.has(fragranceGroup(p)));
  const excludedCount = catalog.length - fresh.length;
  if (!fresh.length) return { candidates: catalog, noveltyNote: '등록된 후보를 모두 살펴보아 기존 향수를 다시 포함했어요.' };
  return { candidates: fresh, noveltyNote: excludedCount ? `이전에 추천한 향수와 같은 향의 농도 변형까지 ${excludedCount}개 후보를 제외하고 다른 향을 살펴봤어요.` : '' };
}
