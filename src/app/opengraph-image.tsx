import { renderShareImage, SHARE_IMAGE_SIZE } from "@/lib/share-image";

export const alt = "Launchpad: new Mac and iOS apps, every Monday";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderShareImage({
    label: "Every Monday",
    title: "New Mac and iOS apps",
    text: "Vote until Sunday. The top three win.",
  });
}
