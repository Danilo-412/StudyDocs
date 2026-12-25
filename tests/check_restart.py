"""Integration check: the real local program survives restart; no external services."""
import argparse, json, os, subprocess, tempfile, time
from pathlib import Path
from urllib.request import build_opener, ProxyHandler, Request
from urllib.error import HTTPError, URLError

p=argparse.ArgumentParser()
p.add_argument('dotnet'); p.add_argument('dll'); p.add_argument('--port', type=int, default=5151); p.add_argument('--out')
a=p.parse_args()
exe=str(Path(a.dotnet).resolve()); dll=Path(a.dll).resolve()
url=f'http://127.0.0.1:{a.port}'
opener=build_opener(ProxyHandler({}))
def request(method,path,body=None,headers=None):
    h={'X-StudyDocs':'1'};h.update(headers or {})
    req=Request(url+path,method=method,data=body,headers=h)
    try: resp=opener.open(req,timeout=2)
    except HTTPError as e:resp=e
    with resp:return resp.status,resp.read()
def start(env):
    child=subprocess.Popen([exe,str(dll)],cwd=dll.parent,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        for _ in range(60):
            if child.poll() is not None:raise AssertionError('Сервер не запустился')
            try:
                code,b=request('GET','/api/health')
                if code==200 and json.loads(b)['storageMode']=='local':return child
            except (OSError,URLError):pass
            time.sleep(.15)
        raise AssertionError('Сервер не готов')
    except BaseException:stop(child);raise
def stop(child):
    child.terminate()
    try:child.wait(8)
    except subprocess.TimeoutExpired:child.kill();child.wait()
checks=[]
def verify(desc,value):
    assert value,desc
    checks.append(dict(check=desc,passed=True))
def checkfiles(data,name,expected):
    meta=data/f'{name}.json'; body=data/f'{name}.bin'
    verify('Два файла на диске',meta.is_file() and body.is_file())
    verify('Исходные байты на диске',body.read_bytes()==expected)
    verify('JSON с метаданными',json.loads(meta.read_text())['Title']=='Локальный тест')
with tempfile.TemporaryDirectory(prefix='studydocs-check-') as tmp:
    data=Path(tmp)/'data'
    env={**os.environ,'StudyDocs__Port':str(a.port),'Storage__LocalPath':str(data)}
    # Deliberately bad URL override: the listener still must use StudyDocs__Port / loopback.
    env['ASPNETCORE_URLS']='http://127.0.0.1:0'
    expected='Проверка сохранения после перезапуска.\n'.encode()
    body=b'--localBoundary\r\nContent-Disposition: form-data; name="title"\r\n\r\n'+ 'Локальный тест'.encode()+b'\r\n--localBoundary\r\nContent-Disposition: form-data; name="type"\r\n\r\n'+'Конспект'.encode()+b'\r\n--localBoundary\r\nContent-Disposition: form-data; name="file"; filename="restart.txt"\r\nContent-Type: text/plain\r\n\r\n'+expected+b'\r\n--localBoundary--\r\n'
    s=start(env)
    try:
        code,b=request('POST','/api/documents',body,{'Content-Type':'multipart/form-data; boundary=localBoundary'})
        verify('Загрузка',code==201)
        doc=json.loads(b);mark=doc['id'].replace('-','');checkfiles(data,mark,expected)
        code,_=request('GET','/api/documents',headers={'Host':'external.invalid'})
        verify('Чужой Host отклонён',code==403)
        code,_=request('GET',f'/data/{mark}.bin')
        verify('Файл недоступен напрямую через сайт',code==404)
    finally:stop(s)
    s=start(env)
    try:
        code,b=request('GET','/api/documents')
        verify('Запись после перезапуска',code==200 and [doc]==json.loads(b))
        code,b=request('GET',f"/api/documents/{doc['id']}/download")
        verify('Байты после перезапуска',code==200 and b==expected)
        code,_=request('DELETE',f"/api/documents/{doc['id']}")
        verify('Удаление с диска',code==204 and not list(data.iterdir()))
    finally:stop(s)
report={'passed':len(checks),'checks':checks,'environment':'Linux x64 / local ASP.NET Core process'}
if a.out:Path(a.out).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(f'PASS: {len(checks)} persistence and loopback checks')
