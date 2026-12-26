import { useState } from 'react';
import { AlertCircle, Sparkles } from 'lucide-react';
import { DEVICE_FORMATS, type DeviceFormatKey } from '../types/wallpaper';

const STYLES = [
  'Minimal Photography',
  'Architectural Brutalism',
  '3D Optical Render',
  'Atmospheric Landscape',
  'Monochrome Study',
  'Cyberpunk Nocturne',
  'Abstract Texture',
  'Anime-Inspired Original',
];

export function CreatePage() {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState(STYLES[0]);
  const [deviceFormat, setDeviceFormat] =
    useState<DeviceFormatKey>('desktop-16-9');
  const [resolution, setResolution] = useState('4K UHD (3840×2160)');
  const [colorPreference, setColorPreference] = useState('');

  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <h1 className="section-title">Create</h1>
          <p className="section-subtitle">
            Generate custom wallpapers on demand tailored to your exact display.
          </p>
        </div>
        <span className="section-meta">Phase 5 · Service Not Connected</span>
      </div>

      <div className="v2-split">
        <section className="v2-panel" aria-label="Wallpaper generation request">
          <form
            className="form-stack"
            onSubmit={(event) => event.preventDefault()}
          >
            <div className="field-group">
              <label htmlFor="create-prompt" className="field-label">
                Prompt
              </label>
              <textarea
                id="create-prompt"
                className="field-textarea"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the scene, lighting, mood, and composition..."
              />
            </div>

            <div className="form-grid-2">
              <div className="field-group">
                <label htmlFor="create-style" className="field-label">
                  Visual Style
                </label>
                <select
                  id="create-style"
                  className="field-select"
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                >
                  {STYLES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label htmlFor="create-format" className="field-label">
                  Device Format
                </label>
                <select
                  id="create-format"
                  className="field-select"
                  value={deviceFormat}
                  onChange={(e) =>
                    setDeviceFormat(e.target.value as DeviceFormatKey)
                  }
                >
                  {DEVICE_FORMATS.map((fmt) => (
                    <option key={fmt.key} value={fmt.key}>
                      {fmt.label} ({fmt.aspectRatio})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field-group">
                <label htmlFor="create-resolution" className="field-label">
                  Target Resolution
                </label>
                <select
                  id="create-resolution"
                  className="field-select"
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                >
                  <option>4K UHD (3840×2160)</option>
                  <option>UWQHD (3440×1440)</option>
                  <option>Tablet Retina (2048×1536)</option>
                  <option>Phone Tall (1170×2532)</option>
                </select>
              </div>

              <div className="field-group">
                <label htmlFor="create-color" className="field-label">
                  Color Preference (Optional)
                </label>
                <input
                  id="create-color"
                  type="text"
                  className="field-input"
                  value={colorPreference}
                  onChange={(e) => setColorPreference(e.target.value)}
                  placeholder="e.g. matte black, slate blue, silver"
                />
              </div>
            </div>

            <div className="notice-box" role="status">
              <AlertCircle
                size={16}
                strokeWidth={1.8}
                style={{ flexShrink: 0, marginTop: '2px' }}
                aria-hidden="true"
              />
              <span>
                <strong>Custom AI generation is paused under the $0 budget policy.</strong>{' '}
                No paid generation APIs are connected, no requests are sent, and
                no sample image is presented as a new result. This tool will
                only activate if a verified free provider with a hard usage cap
                is explicitly approved and configured.
              </span>
            </div>

            <button type="submit" className="btn-primary" disabled>
              <Sparkles size={15} strokeWidth={1.9} aria-hidden="true" />
              <span>Generate Wallpaper (Unavailable)</span>
            </button>
          </form>
        </section>

        <aside className="v2-panel" aria-label="Generation output and setup">
          <div className="panel-label">
            <span>Output Preview</span>
            <span>Idle</span>
          </div>

          <div
            className="empty-state"
            style={{ minHeight: '260px', padding: '32px 20px' }}
          >
            <div className="empty-icon">
              <Sparkles size={18} strokeWidth={1.7} aria-hidden="true" />
            </div>
            <h2 className="empty-title" style={{ fontSize: '1.1rem' }}>
              Awaiting backend connection
            </h2>
            <p className="empty-description" style={{ marginBottom: 0 }}>
              Once connected in Phase 5, live generation progress, final
              artwork preview, download options, and signed-in generation
              history will appear here.
            </p>
          </div>

          <div style={{ marginTop: '18px' }}>
            <div className="panel-label">
              <span>History</span>
              <span>Sign-in Required</span>
            </div>
            <p className="section-subtitle" style={{ fontSize: '0.857rem' }}>
              Per-user generation history and usage limits require Phase 4
              managed authentication and persistent storage.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
