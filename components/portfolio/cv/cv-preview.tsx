import { CvData } from "./cv-types";
import { ModernTemplate } from "./templates/modern-template";
import { MinimalTemplate } from "./templates/minimal-template";

export function CvPreview({
  data,
  template,
}: {
  data: CvData;
  template: "modern" | "minimal";
}) {
  return template === "minimal" ? (
    <MinimalTemplate data={data} />
  ) : (
    <ModernTemplate data={data} />
  );
}