import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  pages,
  address,
  resolveSite,
  pageTitle,
} from "../src/win7/apps/search";
import {
  initial,
  reply,
  faces,
  faceURL,
} from "../src/components/QQ2016/conversations";

test("站点地址、标题和搜索结果一一对应，拦截伪装域名和非目录路径", () => {
  for (const p of pages) {
    const url = address(p);
    assert.equal(resolveSite(url), p, url);
    assert.equal(pageTitle(url), p.title);
    assert.equal(resolveSite(url.replace("http:", "https:")), p);
    assert.equal(resolveSite(url + "/missing"), undefined);
  }
  for (const invalid of [
    "file:///example",
    "javascript:alert(1)",
    "https://www.hao123.com@elsewhere.example/",
    "https://tieba.baidu.com.other.example",
    "https://news.qq.com:8080/",
    "https://news.qq.com/?next=http://google.com",
    "https://example.org/",
    "/island/index.html",
  ])
    assert.equal(resolveSite(invalid), undefined, invalid);
});
test("聊天状态、附件和群成员影响本地回复", () => {
  const get = (id: string) => initial.find((c) => c.id === id)!;
  assert.equal(reply(get("pc"), "在吗"), undefined);
  assert.match(reply(get("wei"), "几点")!.content!, /八点/);
  assert.ok(reply(get("sky"), "发张原图")?.isImage);
  const group = get("badminton");
  assert.ok(group.members!.includes(reply(group, "时间")!.author!));
  assert.match(reply(group, "附件", { fileId: "local" })!.content!, /收到/);
});
test("QQ 表情是独立 GIF，群组和好友的消息编号不重复", () => {
  assert.equal(Object.keys(faces).length, 50);
  for (const name of Object.keys(faces))
    assert.equal(
      readFileSync("public" + faceURL(name))
        .subarray(0, 3)
        .toString(),
      "GIF",
    );
  for (const c of initial)
    assert.equal(new Set(c.messages.map((m) => m.id)).size, c.messages.length);
});
