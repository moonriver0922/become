import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Explore from "../app/components/Explore";
import SourceDisclosure from "../app/components/SourceDisclosure";

test("Finance entries preserve arbitrary topic input and identify prerequisite previews without fake mastery", () => {
  const html = renderToStaticMarkup(
    createElement(Explore, {
      run: async () => {},
      busy: false,
      configured: true,
      curriculum: [
        {
          id: "FIN-EPS",
          name: "每股收益与盈利口径",
          prerequisites: ["企业盈利与现金"],
        },
      ],
    }),
  );
  assert.ok(html.includes("想学的内容"));
  assert.ok(html.includes("每股收益与盈利口径"));
  assert.ok(html.includes("企业盈利与现金"));
  assert.equal(html.includes("已掌握"), false);
});
test("optional provenance disclosure labels canonical local sources and escapes external metadata", () => {
  const html = renderToStaticMarkup(
    createElement(SourceDisclosure, {
      sources: {
        mode: "local_canonical",
        nodeId: "FIN-PROFIT",
        nodeName: "企业盈利与现金",
        packVersion: "v1",
        sources: [
          {
            id: "sec",
            title: "<script>unsafe</script>",
            issuer: "SEC",
            url: "https://www.sec.gov/",
            version: "v1",
            jurisdiction: "U.S.",
          },
        ],
      },
    }),
  );
  assert.ok(html.includes("本地核验资料"));
  assert.ok(html.includes("noopener noreferrer"));
  assert.equal(html.includes("<script>unsafe"), false);
});
