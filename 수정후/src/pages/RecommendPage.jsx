import { useEffect, useRef, useState } from 'react';
import PerfumeCard from '../components/PerfumeCard.jsx';
import { requestRecommendations } from '../services/recommendService.js';
import { apiUrl } from '../services/apiConfig.js';
import { fragranceFamilies as kinds } from '../data/fragranceFamilies.js';

const examples = ['포근한 우디향, 너무 달지 않게', '깨끗한 흰 셔츠와 어울리는 비누향', '여름 바다처럼 시원한 향'];
const statusLabels = { idle: '대기', loading: '요청 중', success: '성공', error: '오류' };

export default function RecommendPage({ onDetail, onCompare, comparedIds }) {
  // 6~7장: 함수 컴포넌트의 State. 11장: value/onChange를 사용하는 제어 폼.
  const [moodText, setMoodText] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [family, setFamily] = useState('');
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [configured, setConfigured] = useState(null);
  const [accessCodeRequired, setAccessCodeRequired] = useState(false);
  const [accessCode, setAccessCode] = useState('');
  const fileRef = useRef(null);
  const requestRef = useRef(null);
  const resultRef = useRef(null);
  const seenIdsRef = useRef([]);
  const retryIdsRef = useRef([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(apiUrl('/api/health'), { signal: controller.signal }).then((r) => r.json()).then((data) => { setConfigured(data.keyConfigured); setAccessCodeRequired(Boolean(data.accessCodeRequired)); }).catch(() => {});
    return () => { controller.abort(); requestRef.current?.abort(); };
  }, []);
  // 7장 useEffect: 사진 변경 시 미리보기를 만들고, 이전 임시 URL을 정리합니다.
  useEffect(() => {
    if (!imageFile) { setPreviewUrl(''); return; }
    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);
  useEffect(() => { if (status === 'success') resultRef.current?.focus(); }, [status]);

  function selectImage(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('5MB 이하의 JPG, PNG, WEBP 사진을 선택해 주세요.');
      setStatus('error'); setResult(null);
      event.target.value = '';
      return;
    }
    setImageFile(file);
    setError(''); setStatus('idle'); setResult(null);
  }
  // 7장 useRef: State뿐 아니라 브라우저의 실제 파일 입력 값도 함께 비웁니다.
  function removeImage() { setImageFile(null); if (fileRef.current) fileRef.current.value = ''; }
  function reset() {
    requestRef.current?.abort();
    requestRef.current = null;
    seenIdsRef.current = []; retryIdsRef.current = [];
    removeImage(); setMoodText(''); setFamily(''); setResult(null); setError(''); setStatus('idle');
  }
  // 8장 이벤트 + 9장 조건부 렌더링: 고정 결과가 아니라 실제 서버 응답으로 화면을 전환합니다.
  async function submit(event, preferDifferent = false) {
    event?.preventDefault();
    if (requestRef.current) return;
    if (!imageFile && !moodText.trim()) { setError('사진이나 원하는 느낌을 하나 이상 입력해 주세요.'); setStatus('error'); setResult(null); return; }
    if (accessCodeRequired && !accessCode.trim()) { setError('교수님과 수강생에게 공유된 수업 접속 비밀번호를 입력해 주세요.'); setStatus('error'); setResult(null); return; }
    const controller = new AbortController();
    const previousIds = preferDifferent ? seenIdsRef.current : status === 'error' ? retryIdsRef.current : [];
    retryIdsRef.current = previousIds;
    requestRef.current = controller;
    setStatus('loading'); setError(''); setResult(null);
    try {
      const data = await requestRecommendations({ imageFile, moodText: moodText.trim(), family, previousIds, accessCode: accessCode.trim(), signal: controller.signal });
      if (controller.signal.aborted) return;
      seenIdsRef.current = [...new Set([...previousIds, ...data.recommendations.map(p => p.id)])].slice(-120);
      setResult(data); setStatus('success');
    } catch (e) {
      if (!controller.signal.aborted && e.name !== 'AbortError') { setError(e.message || '서버에 연결하지 못했어요. 서버 실행 상태를 확인해 주세요.'); setStatus('error'); }
    } finally { if (requestRef.current === controller) requestRef.current = null; }
  }

  return <main className="page-shell recommend-page">
    <div className="page-heading"><p className="eyebrow">YOUR MOOD, YOUR SCENT</p><h1>당신이 원하는 느낌을<br /><em>향기로 찾아보세요</em></h1>
      <p>사진 한 장이나 짧은 문장으로 시작하세요.<br className="mobile-only" /> 여러 향수를 한곳에서 추천받고 비교할 수 있어요.</p></div>
    <p className={`request-status request-status-${status}`} role="status" aria-label="추천 요청 상태" aria-live="polite" aria-atomic="true"><span>요청 상태</span><strong>{statusLabels[status]}</strong></p>
    <form className="recommend-form" onSubmit={submit} aria-busy={status === 'loading'}>
      <fieldset disabled={status === 'loading'}><legend className="sr-only">사진과 원하는 향 입력</legend>
        <div className="input-columns">
          <div className="photo-input"><div className="field-heading"><label htmlFor="image-input">분위기를 담은 사진</label><span>선택</span></div>
            <div className={`upload-zone ${previewUrl ? 'has-preview' : ''}`}>
              {previewUrl ? <img className="upload-preview" src={previewUrl} alt="선택한 사진 미리보기" /> : <div className="upload-placeholder"><span className="picture-symbol" aria-hidden="true">▧</span><strong>사진을 선택해 주세요</strong><p>오늘의 옷차림, 공간, 좋아하는 풍경</p></div>}
              <input id="image-input" ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={selectImage} aria-describedby="image-help" />
              <span className="upload-label">{previewUrl ? '다른 사진 선택' : '사진 선택'}</span>
            </div>
            <div className="upload-help"><p id="image-help">JPG, PNG, WEBP · 최대 5MB</p>{imageFile && <button type="button" className="text-button" onClick={removeImage}>사진 삭제</button>}</div>
          </div>
          <div className="mood-input"><div className="field-heading"><label htmlFor="mood-input">어떤 향을 찾고 있나요?</label><span>사진 없이 글만 적어도 좋아요</span></div>
            <textarea id="mood-input" value={moodText} onChange={(e) => setMoodText(e.target.value)} maxLength={1000} placeholder="예: 비 오는 날의 차분한 느낌. 포근한 우디향이 좋고, 너무 달지 않았으면 좋겠어요." rows={6} aria-describedby="text-help" />
            <p id="text-help" className="character-count">{moodText.length} / 1,000자</p>
            <label className="select-label" htmlFor="family-input">원하는 향의 종류 <span>선택</span></label>
            <select id="family-input" value={family} onChange={(e) => setFamily(e.target.value)}>{kinds.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            <div className="example-chips" aria-label="입력 예시">{examples.map((value) => <button type="button" key={value} onClick={() => setMoodText(value)}>{value}</button>)}</div>
          </div>
        </div>
      </fieldset>
      <p className="privacy-note">사진·글·선택한 향 종류를 함께 분석해 어울리는 향을 찾아요. 업로드한 사진은 추천 처리에 사용되며 앱 서버에 저장하지 않습니다.</p>
      {accessCodeRequired && <div className="class-access"><label htmlFor="class-code">수업 접속 비밀번호</label><input id="class-code" type="password" autoComplete="off" value={accessCode} onChange={(event) => setAccessCode(event.target.value)} disabled={status === 'loading'} /><p>교수님과 수강생에게 별도로 공유된 비밀번호를 입력하세요.</p></div>}
      {configured === false && <p className="setup-notice">추천 서비스 연결 준비 중입니다. 잠시 후 다시 이용해 주세요.</p>}
      {error && <p className="error-message" role="alert">{error}</p>}
      <div className="form-actions"><button className="button button-gold" type="submit" disabled={status === 'loading'}>{status === 'loading' ? '어울리는 향을 찾고 있어요…' : status === 'error' ? '다시 시도' : '내 분위기에 맞는 향수 추천받기'}</button><button className="button button-quiet" type="button" onClick={reset}>초기화</button></div>
    </form>
    {status === 'loading' && <div className="loading-state" role="status"><span className="loading-orbit" aria-hidden="true" /><h2>당신의 분위기와 어울리는 향을 찾고 있어요</h2><p>사진과 글을 함께 살피고, 등록된 향수에서 후보를 고르고 있습니다.</p></div>}
    {status === 'success' && result && <section className="result-section" ref={resultRef} tabIndex={-1} aria-labelledby="result-title">
      <div className="analysis-panel"><p className="eyebrow">YOUR MOOD & SCENT</p><h2 id="result-title">이런 분위기를 찾고 계시는군요</h2><p>{result.analysis.summary}</p><div className="keyword-list">{result.analysis.keywords.map((k, i) => <span key={`${k}-${i}`}>{k}</span>)}</div></div>
      <div className="selection-note"><h3>향수 선택 안내</h3><p>{result.analysis.selectionNote}</p><span>{result.catalogSize ?? result.candidateCount}개 향수에서 입력을 함께 반영한 {result.candidateCount}개 후보를 살펴봤어요. 개수를 채우기 위한 추천은 하지 않습니다.</span>{result.noveltyNote && <p className="novelty-note">{result.noveltyNote}</p>}</div>
      {result.recommendations.length > 0 ? <>
        <div className="result-heading"><div><p className="eyebrow">YOUR SCENT SELECTION</p><h2>분위기에 가까운 {result.recommendations.length}가지 향</h2></div><p>주요 향과 추천 이유를 비교하고<br />마음에 드는 향수를 골라보세요.</p></div>
        <div className="perfume-grid recommendation-grid">{result.recommendations.map((p) => <PerfumeCard key={p.id} perfume={p} onDetail={onDetail} onCompare={onCompare} compared={comparedIds.includes(p.id)} />)}</div>
      </> : <div className="empty-recommendations"><h2>분위기는 분석했지만, 맞는 향수 후보가 없어요</h2><p>현재 등록된 향수에 어울리는 제품이 없어 추천을 비워 두었어요.</p><a className="button button-outline" href="#season">등록된 향수 둘러보기</a></div>}
      <p className="fine-print">입력한 분위기를 바탕으로 고른 향수입니다. 실제 향은 피부와 환경에 따라 다를 수 있어요.</p>
      <div className="recommend-again"><div><h3>다른 추천도 받아볼까요?</h3><p>사진·글·향 종류는 유지하고, 이미 추천한 제품을 피해 다른 향수를 찾아요.</p></div><button className="button button-gold" type="button" onClick={() => submit(undefined, true)}>다시 추천받기</button></div>
    </section>}
    {status !== 'loading' && !result && <div className="recommend-benefits"><p>사진만, 글만, 또는 함께</p><p>여러 제품의 향과 이유를 한눈에</p><p>입력을 조금 바꿔 다시 추천</p></div>}
  </main>;
}
