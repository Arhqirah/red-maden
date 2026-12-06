export function StatTile(props: { icon: React.ReactNode; label: string; value: string; unit?: string }) {
  return (
    <div className="tile stat">
      <div className="tile-head" style={{ marginBottom: 0 }}>
        <span className="muted">{props.label}</span>
        <span className="icon" aria-hidden="true">{props.icon}</span>
      </div>
      <p className="value">
        {props.value}
        {props.unit && <small>{props.unit}</small>}
      </p>
    </div>
  );
}
