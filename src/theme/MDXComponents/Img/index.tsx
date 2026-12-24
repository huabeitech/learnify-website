import React from "react";
import type { Props } from "@theme/MDXComponents/Img";
import Img from "@theme-original/MDXComponents/Img";

export default function DocImage(props: Props) {
  return (
    <a href={props.src} target="_blank" rel="noopener" title="查看原图" className="doc-image">
      <Img {...props} />
    </a>
  );
}
