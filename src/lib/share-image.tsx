import { ImageResponse } from "next/og";

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

/** The picture social apps show for a link: small label, icon, large name. */
export function renderShareImage({
  label,
  title,
  text,
  icon,
}: {
  label: string;
  title: string;
  text: string;
  icon?: string | null;
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#ffffff",
          color: "#111111",
          padding: 64,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 26,
          }}
        >
          <span>Launchpad</span>
          <span style={{ color: "#6b6b6b" }}>{label}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center" }}>
          {icon && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={icon}
              alt=""
              width={200}
              height={200}
              style={{ borderRadius: 46, marginRight: 48, objectFit: "cover" }}
            />
          )}
          <div
            style={{
              display: "flex",
              flex: 1,
              fontSize: title.length > 18 ? 76 : 116,
              letterSpacing: "-0.05em",
              lineHeight: 1,
            }}
          >
            {title}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 32, color: "#6b6b6b" }}>
          {text}
        </div>
      </div>
    ),
    SHARE_IMAGE_SIZE
  );
}
