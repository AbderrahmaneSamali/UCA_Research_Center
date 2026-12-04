import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import {
  ExternalLink,
  Loader2,
  Lock,
  Monitor,
  Smartphone,
  Tablet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Full-screen preview pop-up. It replaces the previews that used to open in
 * a new tab: a bar with the title and actions, and below it the page as
 * visitors will see it, on a computer, a tablet or a phone.
 */

export type Device = "desktop" | "tablet" | "mobile";

/** Widths the page is laid out at, before being scaled down to fit. */
const DEVICES: { id: Device; label: string; width: number; icon: ReactNode }[] =
  [
    {
      id: "desktop",
      label: "Ordinateur",
      width: 1366,
      icon: <Monitor aria-hidden="true" />,
    },
    {
      id: "tablet",
      label: "Tablette",
      width: 820,
      icon: <Tablet aria-hidden="true" />,
    },
    {
      id: "mobile",
      label: "Téléphone",
      width: 390,
      icon: <Smartphone aria-hidden="true" />,
    },
  ];

const CHROME_HEIGHT = 34;

export function PreviewShell({
  open,
  onOpenChange,
  eyebrow = "Aperçu",
  title,
  description,
  toolbar,
  actions,
  notices,
  children,
  bodyClassName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  toolbar?: ReactNode;
  actions?: ReactNode;
  notices?: ReactNode;
  children: ReactNode;
  bodyClassName?: string;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="preview-dialog__overlay" />
        <DialogPrimitive.Content className="preview-dialog">
          <header className="preview-dialog__bar">
            <div className="preview-dialog__heading">
              <p className="preview-dialog__eyebrow">{eyebrow}</p>
              <DialogPrimitive.Title className="preview-dialog__title">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="sr-only">
                  {description}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">
                  Aperçu de la page publique
                </DialogPrimitive.Description>
              )}
            </div>
            {toolbar ? (
              <div className="preview-dialog__toolbar">{toolbar}</div>
            ) : null}
            <div className="preview-dialog__actions">
              {actions}
              <DialogPrimitive.Close
                className="preview-dialog__icon"
                aria-label="Fermer l’aperçu"
                title="Fermer (Échap)"
              >
                <X aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>
          </header>
          {description || notices ? (
            <div className="preview-dialog__notices">
              {description ? (
                <p className="preview-dialog__description" aria-hidden="true">
                  {description}
                </p>
              ) : null}
              {notices}
            </div>
          ) : null}
          <div className={cn("preview-dialog__body", bodyClassName)}>
            {children}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function DeviceSwitch({
  value,
  onChange,
}: {
  value: Device;
  onChange: (device: Device) => void;
}) {
  return (
    <div
      className="device-switch"
      role="radiogroup"
      aria-label="Largeur d’écran"
    >
      {DEVICES.map((device) => (
        <button
          key={device.id}
          type="button"
          role="radio"
          aria-checked={value === device.id}
          title={`${device.label} · ${device.width} px`}
          className="device-switch__option"
          onClick={() => onChange(device.id)}
        >
          {device.icon}
          <span>{device.label}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * The page laid out at the device's real width, then scaled down to fit the
 * pop-up, like a browser's responsive mode: a tablet layout stays a tablet
 * layout even on a small laptop screen.
 */
export function DeviceFrame({
  device,
  address,
  children,
}: {
  device: Device;
  address: string;
  children: ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () =>
      setBox({ width: el.clientWidth, height: el.clientHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const width = DEVICES.find((d) => d.id === device)?.width ?? 1366;
  const border = device === "mobile" ? 10 : 1;
  // Until the stage is measured, the page shows unscaled.
  const measured = box.width > 0 && box.height > 0;
  const scale = measured ? Math.min(1, (box.width - border * 2) / width) : 1;
  const screenHeight = measured
    ? Math.max(0, box.height - border * 2 - CHROME_HEIGHT)
    : undefined;

  return (
    <div className="device-stage" ref={stage}>
      <div
        className={`device-frame device-frame--${device}`}
        style={{
          width: measured ? Math.round(width * scale) + border * 2 : undefined,
          borderWidth: border,
        }}
      >
        <div className="device-frame__chrome" aria-hidden="true">
          <span className="device-frame__address">
            <Lock />
            <span>{address}</span>
          </span>
          <span className="device-frame__size">
            {width} px{scale < 0.995 ? ` · ${Math.round(scale * 100)} %` : ""}
          </span>
        </div>
        <div className="device-frame__screen" style={{ height: screenHeight }}>
          <div
            className="device-frame__canvas"
            style={{
              width: measured ? width : undefined,
              height:
                screenHeight === undefined ? undefined : screenHeight / scale,
              transform: scale < 1 ? `scale(${scale})` : undefined,
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PreviewNotice({
  tone = "warning",
  icon,
  children,
}: {
  tone?: "warning" | "success" | "error";
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <p
      className={`preview-notice preview-notice--${tone}`}
      role={tone === "error" ? "alert" : undefined}
    >
      {icon}
      <span>{children}</span>
    </p>
  );
}

const PUBLIC_HOST = "ucacentre.fstg-marrakech.ac.ma";

/**
 * Shows a page of this site in a frame. The framed page is the real one, so
 * its layout reacts to the chosen width like it would on a phone. Links
 * inside it are inert (see SiteLayout), so the preview stays put.
 */
export function SitePreviewDialog({
  open,
  onOpenChange,
  path,
  address,
  eyebrow,
  title,
  description,
  notices,
  actions,
  tabHref,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Page shown in the frame, e.g. /centres/ia. */
  path: string;
  /** Address shown in the frame's bar; defaults to the public address of `path`. */
  address?: string;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  notices?: ReactNode;
  actions?: ReactNode;
  /** Same page in a tab, for those who prefer it. */
  tabHref?: string;
}) {
  const [device, setDevice] = useState<Device>("desktop");
  const [loaded, setLoaded] = useState(false);
  const [nonce, setNonce] = useState(0);

  // Each opening loads a fresh copy of the page.
  useEffect(() => {
    if (!open) return;
    setLoaded(false);
    setNonce(Date.now());
  }, [open, path]);

  // Escape pressed inside the framed page.
  useEffect(() => {
    if (!open) return;
    const onMessage = (event: MessageEvent) => {
      if (
        event.origin === window.location.origin &&
        event.data?.type === "uca:fermer-apercu"
      )
        onOpenChange(false);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [open, onOpenChange]);

  const separator = path.includes("?") ? "&" : "?";
  const src = `${path}${separator}cadre=1&v=${nonce}`;

  return (
    <PreviewShell
      open={open}
      onOpenChange={onOpenChange}
      eyebrow={eyebrow}
      title={title}
      description={description}
      notices={notices}
      toolbar={<DeviceSwitch value={device} onChange={setDevice} />}
      actions={
        <>
          {tabHref ? (
            <a
              className="preview-dialog__icon"
              href={tabHref}
              target="_blank"
              rel="noopener noreferrer"
              title="Ouvrir dans un nouvel onglet"
            >
              <ExternalLink aria-hidden="true" />
              <span className="sr-only">Ouvrir dans un nouvel onglet</span>
            </a>
          ) : null}
          {actions}
        </>
      }
    >
      <DeviceFrame
        device={device}
        address={address ?? `${PUBLIC_HOST}${path.split("?")[0]}`}
      >
        {nonce ? (
          <iframe
            key={nonce}
            className="device-frame__page"
            src={src}
            title="Aperçu de la page"
            onLoad={() => setLoaded(true)}
          />
        ) : null}
        {!loaded ? (
          <div className="device-frame__loading" role="status">
            <Loader2 className="animate-spin" aria-hidden="true" /> Préparation
            de l’aperçu…
          </div>
        ) : null}
      </DeviceFrame>
    </PreviewShell>
  );
}
