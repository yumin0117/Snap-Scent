import { apiUrl } from './apiConfig.js';

// 수업 오리엔테이션의 fetch 비동기 통신. API 요청을 화면 컴포넌트와 분리합니다.
export async function requestRecommendations({ imageFile, moodText, family, previousIds = [], accessCode, signal }) {
  const body = new FormData();
  if (imageFile) body.append('image', imageFile);
  body.append('moodText', moodText);
  body.append('family', family);
  if (previousIds.length) body.append('previousIds', JSON.stringify(previousIds));
  let response;
  const headers = accessCode ? { 'X-Class-Code': accessCode } : {};
  try { response = await fetch(apiUrl('/api/recommend'), { method: 'POST', body, headers, signal }); }
  catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('서버에 연결하지 못했어요. API 서버가 실행 중인지 확인해 주세요.');
  }
  let data;
  try { data = await response.json(); }
  catch { throw new Error('서버 응답을 읽지 못했어요. API 서버가 실행 중인지 확인해 주세요.'); }
  if (!response.ok) throw new Error(data.error?.message || '추천을 요청하지 못했어요. 다시 시도해 주세요.');
  if (!data.analysis || !Array.isArray(data.recommendations) || data.source !== 'gemini') throw new Error('올바른 분석 결과가 도착하지 않았어요. 다시 시도해 주세요.');
  return data;
}
