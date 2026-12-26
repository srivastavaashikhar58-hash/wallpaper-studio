import { Info, Play } from 'lucide-react';
import { EmptyState } from './EmptyState';

interface LiveWallpapersPageProps {
  onBrowseStatic: () => void;
}

const PLATFORM_COMPAT = [
  {
    platform: 'iOS / iPadOS',
    format: 'Live Photo (converted)',
    support: 'Partial',
    note: 'Raw MP4 videos cannot be set directly as native Lock Screen wallpapers without converting to a Live Photo.',
  },
  {
    platform: 'Android',
    format: 'MP4 (H.264, muted)',
    support: 'Native / App',
    note: 'Supported natively on select OEM launchers (e.g., Samsung) or via lightweight live-wallpaper picker apps.',
  },
  {
    platform: 'macOS',
    format: 'MOV / Aerial Loop',
    support: 'Third-party / Aerial',
    note: 'System screen savers accept Aerial-compatible loops; continuous desktop video wallpapers require a companion app.',
  },
  {
    platform: 'Windows 11',
    format: 'MP4 / WebM',
    support: 'Companion App',
    note: 'Requires an app such as Lively Wallpaper or Wallpaper Engine to render looping videos behind desktop icons.',
  },
];

export function LiveWallpapersPage({ onBrowseStatic }: LiveWallpapersPageProps) {
  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <h1 className="section-title">Live Wallpapers</h1>
          <p className="section-subtitle">
            Animated, muted, reduced-motion-aware video wallpaper loops.
          </p>
        </div>
        <span className="section-meta">Phase 3</span>
      </div>

      <div className="form-stack">
        <EmptyState
          icon={<Play size={20} strokeWidth={1.7} />}
          title="No live video wallpapers published yet"
          description="Real looping MP4/WebM wallpaper assets with play/pause controls and muted previews will be uploaded in Phase 3. No placeholder videos are shown here."
          actionLabel="Browse Static Wallpapers"
          onAction={onBrowseStatic}
        />

        <section className="v2-panel" aria-label="Platform compatibility guide">
          <div className="panel-label">
            <span>Platform Compatibility Reference</span>
            <span>Honest OS Support</span>
          </div>

          <div className="table-scroll">
            <table className="compat-table">
              <thead>
                <tr>
                  <th>Platform</th>
                  <th>Format</th>
                  <th>Support</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {PLATFORM_COMPAT.map((row) => (
                  <tr key={row.platform}>
                    <td>{row.platform}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.785rem' }}>
                      {row.format}
                    </td>
                    <td>
                      <span className="status-outline">{row.support}</span>
                    </td>
                    <td>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="notice-box" style={{ marginTop: '16px' }}>
            <Info size={16} strokeWidth={1.8} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <span>
              <strong>Reduced motion:</strong> When Phase 3 ships, video previews
              will default to muted, honor <code>prefers-reduced-motion</code>,
              and provide explicit play/pause controls on every card.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
