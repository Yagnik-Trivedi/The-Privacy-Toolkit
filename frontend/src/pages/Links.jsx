import { useState } from 'react';
import { cleanLink } from '../lib/links';
import { CopyButton, Disclosure, Stamp, Tag, useTitle } from '../components/ui';

export default function Links() {
  useTitle('Link cleaner');
  const [text, setText] = useState('');
  const result = cleanLink(text);
  return (
    <div style={{ maxWidth: 760 }}>
      <div className="page-head">
        <div className="tags"><Tag>Tracking parameters</Tag></div>
        <h1 className="display-l">Share the link. Not where you got it.</h1>
        <p className="body-l">Paste a link to remove the parts that tell a site who shared it and where.</p>
      </div>
      <div className="tool-form">
        <div className="field">
          <label className="label" htmlFor="link">Your link</label>
          <textarea id="link" className="textarea" style={{ minHeight: 96 }} value={text} onChange={(e) => setText(e.target.value)} spellCheck="false" autoCapitalize="none" />
        </div>
        <Disclosure mode="device">Processed on your device · the link is never opened or sent</Disclosure>
        <div aria-live="polite">
          {text.trim() && !result && <p className="err">That is not a web address.</p>}
          {result && (
            <div className="sheet offset" style={{ display: 'grid', gap: 16, justifyItems: 'start' }}>
              <Stamp tone="safe">{result.removed.length ? 'Cleaned' : 'No known tracking'}</Stamp>
              <p style={{ margin: 0, overflowWrap: 'anywhere' }}>{result.url}</p>
              {result.removed.length > 0 && <p className="muted small" style={{ margin: 0, overflowWrap: 'anywhere' }}>Removed: {result.removed.join(', ')}</p>}
              <CopyButton key={result.url} text={result.url} label="Copy link" className="btn" />
            </div>
          )}
        </div>
        <p className="hint">Short links (such as bit.ly) hide their address, and finding it means opening them, so they stay as they are.</p>
      </div>
    </div>
  );
}
