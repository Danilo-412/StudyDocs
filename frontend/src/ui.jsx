import React, { useEffect, useRef, useState } from 'react';
import { Icon, FileGlyph } from './graphics.jsx';
import { api } from './api.js';
export const types = ['Конспект', 'Задание', 'Методичка', 'Другое'];
export const formats = ['PDF', 'DOCX', 'TXT'];
export const extOf = (d) => (d.fileName.split('.').pop() || '').toUpperCase();
export const dateOf = (s) =>
  new Date(s).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
export const bytes = (n) =>
  n < 1024
    ? n + ' Б'
    : n < 1048576
      ? (n / 1024).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' КиБ'
      : (n / 1048576).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' МиБ';
export function Modal({ title, kicker, onClose, children, busy = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current,
      previous = document.activeElement;
    el.showModal();
    return () => {
      el.close();
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-heading"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) {
          let r = ref.current.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            onClose();
        }
      }}
    >
      <div className="dialog-top">
        <span className="section-code">{kicker}</span>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="Закрыть"
          disabled={busy}
        >
          <Icon name="cross" />
        </button>
      </div>
      <h2 id="modal-heading">{title}</h2>
      {children}
    </dialog>
  );
}
export function Upload({ maxMiB, busy, onSave, onClose, serverError }) {
  const [file, F] = useState(null),
    [title, T] = useState(''),
    [type, Y] = useState(types[0]),
    [error, E] = useState(''),
    [drag, D] = useState(false);
  const input = useRef(null),
    counter = useRef(0);
  function choose(files) {
    E('');
    if (files.length !== 1) {
      E('Выберите один файл за раз.');
      return;
    }
    const f = files[0];
    if (!f.size || !/\.(pdf|docx|txt)$/i.test(f.name) || f.size > maxMiB * 1048576) {
      F(null);
      E(
        !f.size
          ? 'Выберите непустой файл.'
          : f.size > maxMiB * 1048576
            ? 'Файл больше ' + maxMiB + ' МиБ.'
            : 'Можно добавить только PDF, DOCX или TXT.',
      );
      return;
    }
    F(f);
    if (!title.trim() || title === file?.name.replace(/\.[^.]+$/, ''))
      T(f.name.replace(/\.[^.]+$/, '').slice(0, 100));
  }
  function submit(e) {
    e.preventDefault();
    if (!file) return E('Выберите файл.');
    if (!title.trim()) return E('Введите название документа.');
    E('');
    const form = new FormData();
    form.append('file', file);
    form.append('title', title.trim());
    form.append('type', type);
    onSave(form);
  }
  return (
    <Modal title="Добавить документ" kicker="АРХИВ / НОВАЯ ЗАПИСЬ" onClose={onClose} busy={busy}>
      <p className="dialog-intro">Файл сохранится на этом компьютере.</p>
      <form onSubmit={submit} noValidate aria-busy={busy}>
        <div
          className={'drop ' + (drag ? 'drag ' : '') + (file ? 'picked' : '')}
          onDragOver={(e) => e.preventDefault()}
          onDragEnter={(e) => {
            e.preventDefault();
            counter.current++;
            D(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            if (--counter.current <= 0) D(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            D(false);
            counter.current = 0;
            if (!busy) choose(e.dataTransfer.files);
          }}
        >
          <button type="button" disabled={busy} onClick={() => input.current.click()}>
            <span className="drop-icon">
              <Icon name={file ? 'file' : 'up'} size={24} />
            </span>
            <strong>{file ? file.name : 'Выбрать или перетащить файл'}</strong>
            <small>
              {file
                ? bytes(file.size) + ' · нажмите, чтобы заменить'
                : 'PDF, DOCX, TXT · до ' + maxMiB + ' МиБ'}
            </small>
          </button>
          <input
            ref={input}
            hidden
            type="file"
            aria-label="Файл"
            accept=".pdf,.docx,.txt"
            disabled={busy}
            onChange={(e) => {
              if (e.target.files.length) choose(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
        <label className="field">
          Название
          <input
            value={title}
            disabled={busy}
            onChange={(e) => T(e.target.value)}
            maxLength="100"
            placeholder="Например, Основы проектирования"
            required
          />
        </label>
        <label className="field">
          Тип документа
          <select value={type} onChange={(e) => Y(e.target.value)} disabled={busy}>
            {types.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        {(error || serverError) && (
          <p role="alert" className="form-error">
            {error || serverError}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="btn quiet" onClick={onClose} disabled={busy}>
            Отмена
          </button>
          <button type="submit" className="btn primary" disabled={busy}>
            <Icon name={busy ? 'clock' : 'plus'} />
            {busy ? 'Сохранение…' : 'Сохранить'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function Details({ d, onClose, busy, onDownload, onDelete, error }) {
  const [preview, P] = useState(null),
    [loading, L] = useState(false),
    [previewError, E] = useState('');
  async function read() {
    L(true);
    E('');
    try {
      const blob = await api('/api/documents/' + d.id + '/download', { file: true });
      const text = await blob.slice(0, 4096).text();
      P(text + (blob.size > 4096 ? '\n…' : ''));
    } catch (e) {
      E(e.message);
    } finally {
      L(false);
    }
  }
  const ext = extOf(d);
  return (
    <Modal title="Карточка документа" kicker="АРХИВ / МЕТАДАННЫЕ" onClose={onClose} busy={busy}>
      <div className={'detail-file ' + ext.toLowerCase()}>
        <FileGlyph ext={ext} />
        <div>
          <small>{d.type}</small>
          <h3>{d.title}</h3>
        </div>
      </div>
      <dl className="detail-list">
        {[
          ['Имя файла', d.fileName],
          ['Формат', ext],
          ['Размер', bytes(d.sizeBytes)],
          ['Дата добавления', dateOf(d.uploadedAtUtc)],
        ].map(([a, b]) => (
          <div key={a}>
            <dt>{a}</dt>
            <dd>{b}</dd>
          </div>
        ))}
      </dl>
      {ext === 'TXT' &&
        (preview === null ? (
          <button className="btn reading" disabled={loading || busy} onClick={read}>
            <Icon name="book" />
            {loading ? 'Чтение…' : 'Прочитать начало текста'}
          </button>
        ) : (
          <pre className="preview-text">{preview}</pre>
        ))}
      {(error || previewError) && (
        <p role="alert" className="form-error">
          {error || previewError}
        </p>
      )}
      <div className="dialog-actions">
        <button className="btn quiet warn" onClick={onDelete} disabled={busy}>
          <Icon name="remove" />
          Удалить
        </button>
        <button className="btn primary" disabled={busy} onClick={() => onDownload(d)}>
          <Icon name="down" />
          Скачать
        </button>
      </div>
    </Modal>
  );
}
