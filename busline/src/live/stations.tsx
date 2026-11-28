// "Trains near you": stations within 800 m with live departures and platforms
// (Tube, DLR, Overground and some Elizabeth line stations; National Rail shows a note).
import { TrainFront, TrainFrontTunnel } from 'lucide-react';
import { railMeta, type LineMeta } from '../lib/lines';
import { useArrivals, type Arrival, type NearbyStation } from './api';
import { LiveIcon } from './NearbySheet';

const fmt = (s: number) => (s < 60 ? 'Due' : `${Math.floor(s / 60)}`);

interface Row { line: LineMeta; platform: string | null; dest: string; etas: number[] }

function rowsFor(st: NearbyStation, arrivals: Arrival[]): Row[] {
  const ids = new Set(st.ids);
  const groups = new Map<string, Row>();
  for (const a of arrivals) {
    if (!ids.has(a.stop)) continue;
    const line = railMeta(a.line);
    if (!line || line.mode === 'tram') continue;
    // one row per line + platform + destination
    const k = `${a.line}|${a.platform ?? ''}|${a.dest}`;
    const g = groups.get(k) ?? groups.set(k, { line, platform: a.platform ?? null, dest: a.dest, etas: [] }).get(k)!;
    if (g.etas.length < 3) g.etas.push(a.eta);
  }
  return [...groups.values()].sort((a, b) => a.etas[0] - b.etas[0]).slice(0, 5);
}

export function StationsNearby({ stations }: { stations: NearbyStation[] }) {
  const ids = stations.flatMap((s) => s.ids).slice(0, 12);
  const { arrivals } = useArrivals(ids, ids.length > 0);
  if (!stations.length) return null;
  return (
    <section className="qsec" aria-label="Trains near you">
      <h4 className="sec"><TrainFront size={15} aria-hidden="true" /> Trains near you</h4>
      {stations.map((st) => {
        const rows = rowsFor(st, arrivals ?? []);
        const lines = st.lines.map((l) => railMeta(l)).filter((x): x is LineMeta => !!x && x.mode !== 'tram');
        const nrOnly = lines.length > 0 && lines.every((l) => l.mode === 'national-rail');
        const Icon = st.modes.includes('tube') ? TrainFrontTunnel : TrainFront;
        return (
          <article key={st.name} className="stcard">
            <div className="st-head">
              <span className="st-ico"><Icon size={19} aria-hidden="true" /></span>
              <span className="st-name"><b>{st.name}</b><small>{Math.max(1, Math.round(st.distance / 80))} min walk</small></span>
              <span className="st-lines" aria-label="Lines">
                {lines.slice(0, 5).map((l) => <span key={l.id} className="cbadge rail" style={{ background: l.colour, color: l.ink }}>{l.short}</span>)}
                {lines.length > 5 && <span className="cmore">+{lines.length - 5}</span>}
              </span>
            </div>
            {rows.map((r, k) => (
              <div key={k} className="st-row">
                <span className="st-rail" style={{ background: r.line.colour }} aria-hidden="true" />
                <span className="st-text"><b>{r.dest || r.line.name}</b><small>{r.line.name}{r.platform ? <><span className="dot" />{r.platform}</> : ''}</small></span>
                <span className="st-eta"><LiveIcon /><b>{r.etas.map(fmt).join(', ')}</b>{r.etas[0] >= 60 && <small>min</small>}</span>
              </div>
            ))}
            {!rows.length && arrivals !== null && (
              <p className="st-note">{nrOnly ? 'National Rail times and platforms are on the station departure boards.' : 'No live departures listed right now. Check the boards at the station.'}</p>
            )}
            {!rows.length && arrivals === null && <p className="st-note">Loading departures…</p>}
          </article>
        );
      })}
    </section>
  );
}
