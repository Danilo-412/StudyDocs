"""Small integration test against a running StudyDocs server. No pip dependencies."""
import argparse, json, uuid
from urllib.request import Request, urlopen
from urllib.error import HTTPError

parser=argparse.ArgumentParser()
parser.add_argument("url",nargs="?",default="http://127.0.0.1:5080")
parser.add_argument("--out",help="Save the HTTP test results as JSON")
args=parser.parse_args()
base=args.url.rstrip("/")
checks=[]; created=[]
def http(method,path,body=None,form=False,guard=True):
    hdr={"X-StudyDocs":"1"} if guard else {}
    if form: hdr["Content-Type"]="multipart/form-data; boundary=StudyDocsBoundary"
    req=Request(base+path,data=body,headers=hdr,method=method)
    try: resp=urlopen(req,timeout=45)
    except HTTPError as err: resp=err
    with resp: return resp.status, resp.read(),resp.headers
def pack(title="Проверочный конспект",kind="Конспект",name="заметка.txt",data="Разбор задачи\n".encode()):
    return b"".join([('--StudyDocsBoundary\r\nContent-Disposition: form-data; name="'+n+'"\r\n\r\n'+v+'\r\n').encode() for n,v in [('title',title),('type',kind)]])+('--StudyDocsBoundary\r\nContent-Disposition: form-data; name="file"; filename="'+name+'"\r\nContent-Type: application/octet-stream\r\n\r\n').encode()+data+b'\r\n--StudyDocsBoundary--\r\n'
def check(desc,ok,code):
    if not ok: raise AssertionError(f"{desc}: HTTP {code}")
    checks.append({"check":desc,"status":code,"passed":True})
try:
    st,b,_=http("GET","/api/health"); h=json.loads(b);check('API и режим хранения',st==200 and h['storageMode']=='local' and h['maxFileMiB']==10,st)
    for n in range(2):
        st,b,hdr=http("POST","/api/documents",pack(),True); d=json.loads(b)
        check('Создать документ' if not n else 'Одинаковое исходное имя, отдельный ID',
              st==201 and d['id'] not in created and d['fileName']=='заметка.txt' and d['sizeBytes']==len('Разбор задачи\n'.encode()) and hdr['Location'].endswith('/download'),st)
        created.append(d['id'])
    st,b,_=http('GET','/api/documents'); doclist=json.loads(b)
    check('Список содержит обе записи',st==200 and all(any(d['id']==i for d in doclist) for i in created),st)
    st,b,hdr=http('GET','/api/documents/'+created[0]+'/download');check('Получены исходные байты и имя вложения',
        st==200 and b=='Разбор задачи\n'.encode() and 'attachment' in hdr.get('Content-Disposition',''),st)
    for desc,argsIn,expect in [('Пустое название',{'title':''},400),('Неверный тип',{'kind':'Нет'},400),
            ('Недопустимое расширение',{'name':'bad.bin'},400),('Пустой файл',{'data':b''},400),
            ('Файл превышает лимит профиля',{'data':b'0'*(h.get('maxFileMiB',10)*1024*1024+1)},413)]:
        st,_,_=http('POST','/api/documents',pack(**argsIn),True);check(desc,st==expect,st)
    st,_,_=http('DELETE','/api/documents/'+created[0],guard=False);check('Изменение без заголовка приложения запрещено',st==403,st)
    st,_,_=http('DELETE','/api/documents/'+created[0]);check('Удаление',st==204,st)
    st,_,_=http('GET','/api/documents/'+created[0]+'/download');check('Нет скачивания после удаления',st==404,st)
    st,_,_=http('DELETE','/api/documents/'+created[0]);check('Повторное удаление',st==404,st)
    st,_,_=http('GET','/api/documents/'+str(uuid.uuid4())+'/download');check('Неизвестный ID',st==404,st)
    result={'storageMode':h['storageMode'],'checks':checks,'passed':len(checks)}
    if args.out:
        with open(args.out,'w',encoding='utf-8') as f: json.dump(result,f,ensure_ascii=False,indent=2)
    print(f"PASS: {h['storageMode']}, {len(checks)} checks")
finally:
    for i in created:
        try: http('DELETE','/api/documents/'+i)
        except Exception: pass
