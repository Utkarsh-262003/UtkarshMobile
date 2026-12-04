import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import s from "./Button.module.css";

type Variant = "primary" | "secondary" | "quiet" | "wine";
type Size = "sm" | "md" | "lg";

interface Common {
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  /** Icon after the label (e.g. arrowRight). */
  iconEnd?: IconName;
  fullWidth?: boolean;
  className?: string;
  children?: ReactNode;
}

type AsButton = Common & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined; loading?: boolean };
type AsLink = Common & { href: string; onClick?: () => void; "aria-label"?: string; prefetch?: boolean };

export type ButtonProps = AsButton | AsLink;

export function Button(props: ButtonProps) {
  const { variant = "primary", size = "md", icon, iconEnd, fullWidth, className, children } = props;
  const cls = [s.btn, s[variant], s[size], fullWidth ? s.full : "", className ?? ""].join(" ");
  const inner = (
    <>
      {icon && <Icon name={icon} size={size === "sm" ? 16 : 18} />}
      {children != null && <span className={s.text}>{children}</span>}
      {iconEnd && <Icon name={iconEnd} size={size === "sm" ? 16 : 18} className={s.end} />}
    </>
  );

  if ("href" in props && props.href !== undefined) {
    return (
      <Link href={props.href} className={cls} onClick={props.onClick} aria-label={props["aria-label"]} prefetch={props.prefetch}>
        {inner}
      </Link>
    );
  }

  const { variant: _v, size: _s, icon: _i, iconEnd: _ie, fullWidth: _f, className: _c, children: _ch, loading, disabled, type, ...rest } = props as AsButton;
  return (
    <button type={type ?? "button"} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <span className={s.spinner} aria-hidden /> : null}
      {inner}
    </button>
  );
}
