import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api.js';
import { ArchiveArt, FileGlyph, Icon } from './graphics.jsx';
import { Modal, Upload, Details, formats, extOf, bytes, dateOf } from './ui.jsx';
import './style.css';

function Sidebar({ page, fmt, setRoute, counts, ready, mobile, hide }) {
  return (
    <>
      <button
        className={'shade ' + (mobile ? 'visible' : '')}
        onClick={hide}
        aria-label="Закрыть меню"
        tabIndex="-1"
      />
      <aside className={mobile ? 'open' : ''}>
        <div className="brand">
          <img src="/mark.svg" width="36" height="36" alt="" />
          <span>StudyDocs</span>
          <button className="menuclose icon-btn" aria-label="Закрыть меню" onClick={hide}>
            <Icon name="cross" />
          </button>
        </div>
        <div className="sidenav">
          <small className="side-label">РАБОЧЕЕ ПРОСТРАНСТВО</small>
          <button
            className={'navitem ' + (page === 'library' && !fmt ? 'active' : '')}
            aria-current={page === 'library' && !fmt ? 'page' : undefined}
            onClick={() => setRoute('library', '')}
          >
            <Icon name="library" />
            Библиотека
          </button>
          <button
            className={'navitem ' + (page === 'storage' ? 'active' : '')}
            aria-current={page === 'storage' ? 'page' : undefined}
            onClick={() => setRoute('storage', '')}
          >
            <Icon name="disk" />О хранилище
          </button>
          <small className="side-label separated">ПО ФОРМАТУ</small>
          {formats.map((f) => (
            <button
              key={f}
              className={'navitem formatnav ' + (page === 'library' && fmt === f ? 'active' : '')}
              aria-pressed={page === 'library' && fmt === f}
              onClick={() => setRoute('library', f)}
            >
              <i className={'formatdot ' + f.toLowerCase()} />
              {f}
              <span className="navcount">{ready ? counts[f] : '—'}</span>
            </button>
          ))}
        </div>
        <div className="side-foot">
          <span className="local-square">
            <Icon name="lock" size={17} />
          </span>
          <span>
            <b>Локальный режим</b>
            <small>Без внешних сервисов</small>
          </span>
        </div>
      </aside>
    </>
  );
}
function Hero({ storage, fmt, open, busy }) {
  return (
    <section className={'hero ' + (storage ? 'technical' : '')}>
      <div>
        <span className="hero-index">
          <i />
          {storage ? '02 / ХРАНИЛИЩЕ' : '01 / БИБЛИОТЕКА'}
        </span>
        <h1>
          {storage ? 'Хранилище' : fmt ? 'Коллекция ' + fmt : 'Учебный архив'}
          <span>.</span>
        </h1>
        <p>
          {storage
            ? 'Что занимает место и где лежат исходные файлы.'
            : 'Конспекты, задания и методички в одном месте.'}
        </p>
        {!storage && (
          <button className="btn cta" onClick={open} disabled={busy}>
            <Icon name="plus" size={17} />
            Добавить документ
          </button>
        )}
      </div>
      <ArchiveArt />
    </section>
  );
}
function Library({
  items,
  shown,
  fmt,
  query,
  setQuery,
  clearFilters,
  openUpload,
  openDetail,
  onDownload,
  busy,
  searchRef,
}) {
  const [sort, S] = useState('recent');
  const sorted = [...shown].sort((a, b) =>
    sort === 'title'
      ? a.title.localeCompare(b.title, 'ru')
      : sort === 'size'
        ? b.sizeBytes - a.sizeBytes
        : Date.parse(b.uploadedAtUtc) - Date.parse(a.uploadedAtUtc),
  );
  return (
    <section className="listing">
      <div className="listing-header">
        <div>
          <div className="section-code">КАТАЛОГ / {fmt || 'ВСЕ ФОРМАТЫ'}</div>
          <div className="headingline">
            <h2>{fmt ? 'Файлы ' + fmt : 'Все документы'}</h2>
            <span className="counter" aria-label={'Документов: ' + sorted.length}>
              {sorted.length}
            </span>
          </div>
        </div>
        <div className="filters">
          <label className="searchbox">
            <Icon name="search" size={17} />
            <input
              ref={searchRef}
              type="search"
              aria-label="Поиск"
              placeholder="Найти документ…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select aria-label="Сортировка" value={sort} onChange={(e) => S(e.target.value)}>
            <option value="recent">Сначала новые</option>
            <option value="title">По названию</option>
            <option value="size">По размеру</option>
          </select>
        </div>
      </div>
      {!sorted.length ? (
        <div className="empty">
          <span className="empty-graphic">
            <Icon name={items.length ? 'search' : 'stack'} size={34} />
          </span>
          <h3>{items.length ? 'Ничего не найдено' : 'Здесь пока нет документов'}</h3>
          <p>
            {items.length
              ? 'Измените запрос или вернитесь ко всем форматам.'
              : 'Начните с одного конспекта, задания или методички.'}
          </p>
          <button className="btn quiet" onClick={items.length ? clearFilters : openUpload}>
            {items.length ? 'Сбросить фильтры' : 'Добавить первый документ'}
          </button>
        </div>
      ) : (
        <div className="tablebox">
          <div aria-hidden="true" className="columns row-head">
            <span>ДОКУМЕНТ</span>
            <span>ТИП</span>
            <span>ДОБАВЛЕН</span>
            <span />
          </div>
          <ul aria-label="Документы">
            {sorted.map((d, i) => (
              <li className="columns row" key={d.id} style={{ '--delay': Math.min(i, 5) * 23 + 'ms' }}>
                <button
                  disabled={busy}
                  className="openfile"
                  onClick={() => openDetail(d)}
                  title={'Открыть карточку: ' + d.title}
                >
                  <FileGlyph ext={extOf(d)} />
                  <span>
                    <strong>{d.title}</strong>
                    <small>
                      {d.fileName} <span>·</span> {bytes(d.sizeBytes)}
                    </small>
                  </span>
                </button>
                <span className="doc-type">{d.type}</span>
                <time dateTime={d.uploadedAtUtc}>{dateOf(d.uploadedAtUtc)}</time>
                <button
                  className="icon-btn getfile"
                  disabled={busy}
                  title="Скачать файл"
                  aria-label={'Скачать ' + d.title}
                  onClick={() => onDownload(d)}
                >
                  <Icon name="down" size={16} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
function Storage({ items, max }) {
  const total = items.reduce((a, d) => a + d.sizeBytes, 0);
  return (
    <section className="listing storage-main">
      <div className="section-code">ОБЗОР / НА ЭТОМ УСТРОЙСТВЕ</div>
      <h2>Состав архива</h2>
      <div className="stats">
        {[
          [items.length, 'Документов', 'stack'],
          [bytes(total), 'Объём файлов', 'disk'],
          [max + ' МиБ', 'Лимит одного файла', 'up'],
        ].map(([value, label, icon]) => (
          <div key={label} className="stat">
            <span>
              <Icon name={icon} size={16} />
              {label}
            </span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="storage-panels">
        <section className="breakdown">
          <h3>Объём по форматам</h3>
          <div className="section-note">Доля от общего размера файлов</div>
          {formats.map((f) => {
            const group = items.filter((d) => extOf(d) === f),
              size = group.reduce((a, d) => a + d.sizeBytes, 0);
            return (
              <div className="meter" key={f}>
                <div>
                  <span>
                    <i className={'formatdot ' + f.toLowerCase()} />
                    {f}
                  </span>
                  <small>{bytes(size)}</small>
                </div>
                <div className="track">
                  <i
                    className={f.toLowerCase()}
                    style={{ width: (total ? (100 * size) / total : 0) + '%' }}
                  />
                </div>
              </div>
            );
          })}
        </section>
        <section className="diskcard">
          <Icon name="folder" size={25} />
          <h3>На вашем компьютере</h3>
          <p>Исходные файлы и их описания сохраняются локально. Интернет для работы не нужен.</p>
          <span>
            <Icon name="lock" size={14} /> Доступ только с этого устройства
          </span>
        </section>
      </div>
    </section>
  );
}
function App() {
  const [items, I] = useState([]),
    [health, H] = useState(null),
    [load, L] = useState(true),
    [ready, R] = useState(false),
    [busy, B] = useState(false);
  const [err, E] = useState(''),
    [notice, N] = useState(''),
    [page, P] = useState('library'),
    [fmt, M] = useState(''),
    [query, Q] = useState(''),
    [dialog, D] = useState(null),
    [mobile, V] = useState(false);
  const searchRef = useRef(null);
  async function refresh() {
    L(true);
    R(false);
    E('');
    try {
      const [h, list] = await Promise.all([api('/api/health'), api('/api/documents')]);
      H(h);
      I(list);
      R(true);
    } catch (e) {
      E(e.message);
    } finally {
      L(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => N(''), 4000);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape') V(false);
      if (
        e.key === '/' &&
        !dialog &&
        !mobile &&
        page === 'library' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [dialog, mobile, page]);
  const route = (p, f) => {
    P(p);
    M(f);
    Q('');
    V(false);
  };
  function modal(v) {
    D(v);
    E('');
    N('');
  }
  async function run(action) {
    if (busy) return;
    B(true);
    E('');
    N('');
    try {
      await action();
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  const save = (form) =>
    run(async () => {
      const d = await api('/api/documents', { method: 'POST', body: form });
      I((a) => [d, ...a]);
      D(null);
      route('library', '');
      N('Документ добавлен в библиотеку.');
    });
  const remove = () =>
    run(async () => {
      const d = dialog.doc;
      await api('/api/documents/' + d.id, { method: 'DELETE' });
      I((a) => a.filter((x) => x.id !== d.id));
      D(null);
      N('Документ удалён.');
    });
  const download = (d) =>
    run(async () => {
      const blob = await api('/api/documents/' + d.id + '/download', { file: true }),
        url = URL.createObjectURL(blob),
        a = document.createElement('a');
      a.href = url;
      a.download = d.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      N('Файл передан на скачивание.');
    });
  const counts = Object.fromEntries(
    formats.map((f) => [f, items.filter((d) => extOf(d) === f).length]),
  );
  const shown = items.filter(
    (d) =>
      (!fmt || extOf(d) === fmt) &&
      [d.title, d.type, d.fileName]
        .join(' ')
        .toLocaleLowerCase('ru')
        .includes(query.trim().toLocaleLowerCase('ru')),
  );
  const openUpload = () => modal({ kind: 'upload' }),
    close = () => modal(null);
  return (
    <>
      <a href="#main" className="skip">
        К содержанию
      </a>
      <Sidebar {...{ page, fmt, counts, ready, mobile }} setRoute={route} hide={() => V(false)} />
      <div className="workspace">
        <header className="top">
          <div className="crumb">
            <button
              className="menubtn icon-btn"
              onClick={() => V(!mobile)}
              aria-label="Открыть меню"
              aria-expanded={mobile}
            >
              <Icon name="menu" />
            </button>
            <Icon name="grid" size={15} />
            <span>Рабочее пространство</span>
            <i>/</i>
            <b>{page === 'library' ? 'Библиотека' : 'Хранилище'}</b>
          </div>
          <div className={'connection ' + (ready ? 'ok' : '')}>
            <i />
            {load ? 'Подключение…' : ready ? 'Сервер доступен' : 'Нет соединения'}
          </div>
        </header>
        <main id="main">
          <Hero storage={page === 'storage'} fmt={fmt} open={openUpload} busy={busy || !ready} />
          {err && !dialog && (
            <div role="alert" className="global-error">
              {err}{' '}
              <button className="btn quiet" onClick={refresh} disabled={busy || load}>
                Повторить
              </button>
            </div>
          )}
          {load ? (
            <p role="status" className="empty">
              Чтение локального архива…
            </p>
          ) : (
            ready &&
            (page === 'storage' ? (
              <Storage items={items} max={health.maxFileMiB} />
            ) : (
              <Library
                {...{ items, shown, fmt, query, openUpload, busy, searchRef }}
                setQuery={Q}
                clearFilters={() => route('library', '')}
                openDetail={(d) => modal({ kind: 'detail', doc: d })}
                onDownload={download}
              />
            ))
          )}
          <footer>
            <span>
              <i /> StudyDocs
            </span>
            <span>Локальная библиотека учебных материалов</span>
          </footer>
        </main>
      </div>
      {dialog?.kind === 'upload' && (
        <Upload
          maxMiB={health.maxFileMiB}
          busy={busy}
          onSave={save}
          onClose={close}
          serverError={err}
        />
      )}
      {dialog?.kind === 'detail' && (
        <Details
          d={dialog.doc}
          onClose={close}
          busy={busy}
          onDownload={download}
          onDelete={() => modal({ kind: 'delete', doc: dialog.doc })}
          error={err}
        />
      )}
      {dialog?.kind === 'delete' && (
        <Modal title="Удалить документ?" kicker="АРХИВ / УДАЛЕНИЕ" onClose={close} busy={busy}>
          <p className="delete-msg">
            «{dialog.doc.title}» будет удалён из локального архива. Отменить это действие нельзя.
          </p>
          {err && (
            <p role="alert" className="form-error">
              {err}
            </p>
          )}
          <div className="dialog-actions">
            <button autoFocus className="btn quiet" onClick={close} disabled={busy}>
              Отмена
            </button>
            <button className="btn danger" onClick={remove} disabled={busy}>
              {busy ? 'Удаление…' : 'Да, удалить'}
            </button>
          </div>
        </Modal>
      )}
      {notice && (
        <div className="toast" role="status">
          <Icon name="check" size={17} />
          {notice}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById('root')).render(<App />);
