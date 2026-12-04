import type { Network } from "@/lib/data/coverage";
import { Icon } from "@/components/ui/Icon";
import { NetworkSymbol } from "./NetworkSymbol";
import s from "./NetworkGuide.module.css";

const LAYERS: { network: Network; text: string; best: string }[] = [
  {
    network: "5G Ultra",
    text: "Our fastest signal, found in busy downtowns. Big downloads finish quickly and video calls stay sharp. It doesn't travel as far through walls, so it is strongest outdoors and near windows.",
    best: "Large downloads, 4K streaming, a hotspot for your laptop.",
  },
  {
    network: "5G",
    text: "Wide-area 5G that reaches suburbs, highways and many smaller towns. Quicker than LTE for streaming and apps, and steady inside most homes.",
    best: "Everyday streaming, maps, video calls.",
  },
  {
    network: "4G LTE",
    text: "The dependable layer underneath everything, with the widest reach. Calls, texts, music and video all work; very large downloads take longer. Your phone moves to it on its own where there's no 5G.",
    best: "Calls, texts and everyday apps, almost anywhere.",
  },
];

/** Section III on /coverage: the three network layers in plain English, plus the Wi-Fi calling tip. */
export function NetworkGuide() {
  return (
    <>
      <ul className={s.layers}>
        {LAYERS.map((l) => (
          <li key={l.network} className={s.layer}>
            <NetworkSymbol network={l.network} size={40} />
            <h3 className={s.name}>{l.network}</h3>
            <p className={s.text}>{l.text}</p>
            <p className={s.best}>
              <span className={s.bestLabel}>Good for</span>
              {l.best}
            </p>
          </li>
        ))}
      </ul>
      <div className={s.tip}>
        <span className={s.tipIcon} aria-hidden>
          <Icon name="wifi" size={26} />
        </span>
        <div className={s.tipBody}>
          <h3 className={s.tipTitle}>Weak signal indoors? Turn on Wi-Fi calling.</h3>
          <p className={s.text}>Calls and texts then travel over your home or office Wi-Fi, from your usual number. It is included on every plan, and it helps most where the board says Partial or Limited indoors.</p>
          <dl className={s.paths}>
            <div>
              <dt>iPhone</dt>
              <dd>Settings › Phone › Wi-Fi Calling</dd>
            </div>
            <div>
              <dt>Android</dt>
              <dd>Settings › Network &amp; internet (or Connections) › Wi-Fi calling. Names vary by phone.</dd>
            </div>
          </dl>
        </div>
      </div>
    </>
  );
}
