import { Clock } from "lucide-react";
import { Offer } from "@/lib/api";
import { kr, time } from "@/lib/format";

export function OfferCard({ offer: o }: { offer: Offer }) {
  const sold = o.quantity - o.quantityLeft;
  return (
    <li className={`offer ${o.status !== "ACTIVE" ? "out" : ""}`}>
      <div className="top">
        <strong>{o.title}</strong>
        {o.status !== "ACTIVE" && <span className="pill">{o.status === "SOLD_OUT" ? "Udsolgt" : "Fjernet"}</span>}
      </div>
      <div className="price-row">
        <span className="price">{kr(o.price)}</span>
        <span className="before"><span className="visually-hidden">Normalpris </span>{kr(o.originalPrice)}</span>
      </div>
      <span className="meta"><Clock size={14} aria-hidden="true" /> Afhentning {time(o.pickupStart)}–{time(o.pickupEnd)}</span>
      <div>
        <div className="bar" role="progressbar" aria-label={`${sold} af ${o.quantity} solgt`}
          aria-valuemin={0} aria-valuemax={o.quantity} aria-valuenow={sold}>
          <span style={{ width: `${(sold / o.quantity) * 100}%` }} />
        </div>
        <span className="muted">{o.quantityLeft} af {o.quantity} tilbage</span>
      </div>
    </li>
  );
}
