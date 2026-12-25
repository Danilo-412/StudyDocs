export async function api(path, {method='GET', body, file=false}={}) {
  const headers={'X-StudyDocs':'1'};
  let res;
  try { res=await fetch(path,{method,headers,body,signal:AbortSignal.timeout(60000)}); }
  catch { throw new Error('Локальный сервер недоступен. Проверьте, запущена ли программа.'); }
  if(!res.ok){
    const p=await res.json().catch(()=>({}));
    throw new Error(p.error || ('Сервер вернул ошибку '+res.status));
  }
  return res.status===204 ? null : file ? res.blob() : res.json();
}
