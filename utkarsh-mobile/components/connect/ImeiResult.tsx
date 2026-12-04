import type { DeviceCheck, Verdict } from "@/lib/data/devices";
import { Badge } from "@/components/ui/Feedback";
import { Icon, type IconName } from "@/components/ui/Icon";
import { formatImei } from "./imei";
import s from "./ImeiResult.module.css";

const MARK: Record<Verdict, IconName> = { compatible: "check", limited: "alert", locked: "lock", incompatible: "x" };

/** The verdict for one IMEI: serif headline, device, capability checklist and a sample note. */
export function ImeiResult({ result }: { result: DeviceCheck }) {
  const caps: [string, boolean, string?][] = [
    ["5G", result.fiveG],
    ["HD Voice", result.volte, "VoLTE"],
    ["eSIM", result.esim],
    ["Unlocked", result.unlocked],
  ];
  return (
    <div className={`${s.result} ${s[result.verdict]}`}>
      <div className={s.head}>
        <span className={s.mark} aria-hidden>
          <Icon name={MARK[result.verdict]} size={24} />
        </span>
        <div className={s.headText}>
          <p className={s.device}>{result.device}</p>
          <h3 className={s.headline}>{result.headline}</h3>
        </div>
      </div>
      <p className={s.detail}>{result.detail}</p>
      <ul className={s.caps} aria-label="What this phone supports">
        {caps.map(([label, ok, note]) => (
          <li key={label} className={ok ? s.yes : s.no}>
            <span className={s.capIcon} aria-hidden>
              <Icon name={ok ? "check" : "x"} size={16} />
            </span>
            <span className={s.capLabel}>{label}</span>
            <span className={s.capValue}>
              {note ? `${note} · ` : ""}
              {ok ? "Yes" : "No"}
            </span>
          </li>
        ))}
      </ul>
      <p className={s.foot}>
        <Badge>Sample result</Badge>
        <span>
          IMEI <span className={s.imei}>{formatImei(result.imei)}</span>
        </span>
      </p>
    </div>
  );
}
