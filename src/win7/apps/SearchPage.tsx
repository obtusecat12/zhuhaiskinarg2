import React, { useState } from "react";
import { useOS } from "../OSContext";
import { Disk, freeName } from "../cmd/files";
import { destination } from "../storage";
import { blocked } from "../maintenance";
import { results, rank, resolvePage, pages, home } from "./search";
import "./search.css";
export { pageTitle, route } from "./search";
const hot = [
  "桌面壁纸",
  "风景图片",
  "Windows 7",
  "QQ表情",
  "猫咪",
  "美食",
  "天气预报",
  "软件下载",
  "篮球",
  "电脑",
];
export function SearchPage({
  url,
  go,
  browser,
}: {
  key?: string;
  url: string;
  go: (url: string) => void;
  browser: string;
}) {
  const { system, settings, vfs, commitFiles, notify } = useOS();
  const p = resolvePage(url);
  const [term, set] = useState(p?.q ?? ""),
    [suggest, focus] = useState(false),
    [preview, view] = useState<(typeof pages)[number]>();
  const denied = blocked(system, browser);
  if (!p || !settings.wifiConnected || denied)
    return (
      <div
        style={{
          margin: "75px auto",
          width: "75%",
          color: "#555",
          fontSize: 14,
        }}
      >
        <h1 className="text-2xl mb-4">
          {browser === "ie"
            ? "Internet Explorer 无法显示该网页"
            : "无法访问此网站"}
        </h1>
        <p>
          {denied
            ? "Windows 防火墙已阻止此程序访问网络。"
            : !settings.wifiConnected
              ? "未连接到 Internet。"
              : "找不到服务器的 DNS 地址。"}
        </p>
        <br />
        {denied
          ? "ERR_NETWORK_ACCESS_DENIED"
          : settings.wifiConnected
            ? "ERR_NAME_NOT_RESOLVED"
            : "ERR_INTERNET_DISCONNECTED"}
      </div>
    );
  const { engine, q, images, page, doc } = p,
    bd = engine === "baidu",
    front = !q && !images;
  const found = rank(q),
    detail = found.find((x) => x.id === doc),
    size = images ? 12 : 6;
  const start = (page - 1) * size;
  const search = (v: string, im = images, n = 1, id = "") =>
    go(results(engine, v.trim(), im, n, id));
  const tips = term
    ? rank(term)
        .map((x) => x.title)
        .slice(0, 6)
    : [];
  const logo = (
    <img
      className="retro-logo"
      onClick={() => go(home(engine))}
      src={"/edition/" + engine + ".png"}
      alt={bd ? "百度" : "Google"}
    />
  );
  function download(item: (typeof pages)[number]) {
    try {
      const d = new Disk(vfs, "folder_downloads"),
        parent = destination(d, d.cwd);
      const n = d.add(
        parent,
        freeName(vfs, parent.id, item.title + "." + item.src.split(".").pop()),
        "text",
      );
      d.update(n, {
        type: "image",
        icon: item.src,
        mediaUrl: item.src,
        sizeBytes: vfs.find((x) => x.mediaUrl === item.src)?.sizeBytes || 0,
      });
      commitFiles(d.nodes);
      notify("下载完成", n.name, item.src);
    } catch (e) {
      notify("无法下载", String(e));
    }
  }
  return (
    <div
      className={
        "retro-search " + (bd ? "bd " : "gg ") + (front ? "front" : "results")
      }
    >
      {front && (
        <nav>
          {(bd
            ? ["新闻", "视频", "图片", "地图", "文库", "贴吧"]
            : ["Gmail", "图片"]
          ).map((t) => (
            <a
              key={t}
              onClick={() =>
                search(
                  (
                    {
                      新闻: "2016",
                      视频: "游戏",
                      地图: "风景",
                      文库: "WPS",
                      贴吧: "猫",
                      Gmail: "QQ",
                    } as Record<string, string>
                  )[t] || "",
                  t === "图片",
                )
              }
            >
              {t}
            </a>
          ))}
          <a
            className="retro-more"
            onClick={() => go(home(bd ? "google" : "baidu"))}
          >
            {bd ? "Google" : "百度"}
          </a>
        </nav>
      )}
      <header>
        {logo}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (term.trim()) search(term);
          }}
        >
          <div className="retro-query">
            <input
              aria-label={bd ? "百度搜索" : "Google 搜索"}
              autoComplete="off"
              value={term}
              onChange={(e) => {
                set(e.target.value);
                focus(true);
              }}
              onFocus={() => focus(true)}
              onBlur={() => focus(false)}
              onKeyDown={(e) => {
                if (e.key === "Escape") focus(false);
              }}
            />
            {suggest && tips.length > 0 && (
              <div className="retro-tips">
                {tips.map((t) => (
                  <div
                    key={t}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      search(t);
                    }}
                  >
                    {t}
                  </div>
                ))}
              </div>
            )}
          </div>
          <button type="submit">
            {bd ? "百度一下" : front ? "Google 搜索" : "搜索"}
          </button>
          {!bd && front && (
            <button
              type="button"
              onClick={() => {
                const first = rank(term)[0];
                if (first)
                  search(term || "壁纸", false, 1, term ? first.id : "1");
                else search(term);
              }}
            >
              手气不错
            </button>
          )}
        </form>
      </header>
      {front ? (
        <footer>
          {bd
            ? "把百度设为主页　　 关于百度　　 About Baidu　　 ©2016 Baidu"
            : "广告　　 商务　　 Google 大全　　　　　　　　　　 隐私权　　 条款　　 设置"}
        </footer>
      ) : (
        <>
          <div className="retro-tabs">
            <a
              className={!images ? "on" : ""}
              onClick={() => search(q || "2016", false)}
            >
              {bd ? "网页" : "全部"}
            </a>
            <a className={images ? "on" : ""} onClick={() => search(q, true)}>
              图片
            </a>
            <a onClick={() => search("2016", false)}>新闻</a>
            <a onClick={() => search("壁纸", false)}>更多 ▾</a>
            <span>搜索工具</span>
          </div>
          <article className={images ? "photo-results" : ""}>
            {detail ? (
              <>
                <a onClick={() => search(q, false, page)}>‹ 返回搜索结果</a>
                <h2>{detail.title}</h2>
                <small>{detail.domain}　 2016-12-08</small>
                <p>{detail.body}</p>
                <img
                  style={{ maxWidth: "75%", maxHeight: 340 }}
                  src={detail.src}
                  onClick={() => view(detail)}
                />
              </>
            ) : (
              <>
                <small>
                  {bd
                    ? "百度为您找到相关结果 " + found.length + " 个"
                    : "找到约 " +
                      found.length +
                      " 条结果 （用时 0.0" +
                      (2 + (found.length % 6)) +
                      " 秒）"}
                </small>
                {!found.length && (
                  <p>
                    没有找到与“{q}”相符的结果。请检查拼写，或尝试其他关键词。
                  </p>
                )}
                <div className={images ? "retro-grid" : ""}>
                  {found.slice(start, start + size).map((x) =>
                    images ? (
                      <div key={x.id} onClick={() => view(x)}>
                        <img src={x.src} />
                        <small>{x.title}</small>
                      </div>
                    ) : (
                      <section key={x.id}>
                        <a onClick={() => search(q, false, page, x.id)}>
                          {x.title}
                        </a>
                        {!bd && (
                          <div className="retro-domain">{x.domain}/　▾</div>
                        )}
                        <div>
                          2016年12月{(Number(x.id) % 12) + 1}日 - {x.body}
                        </div>
                        {bd && (
                          <div className="retro-domain">
                            {x.domain}/　 百度快照
                          </div>
                        )}
                      </section>
                    ),
                  )}
                </div>
                <p>
                  相关搜索　
                  {hot.slice(0, 6).map((t) => (
                    <a key={t} onClick={() => search(t)}>
                      {t}　
                    </a>
                  ))}
                </p>
                {Array.from(
                  { length: Math.ceil(found.length / size) },
                  (_, i) => (
                    <a
                      key={i}
                      className="retro-number"
                      style={{ color: i + 1 === page ? "#222" : "#00c" }}
                      onClick={() => search(q, images, i + 1)}
                    >
                      {i + 1}
                    </a>
                  ),
                )}
              </>
            )}
          </article>
        </>
      )}
      {preview && (
        <div className="retro-view" onClick={() => view(undefined)}>
          <img src={preview.src} />
          <div>
            {preview.title}　
            <button
              onClick={(e) => {
                e.stopPropagation();
                download(preview);
              }}
            >
              保存到下载
            </button>
            　关闭 ×
          </div>
        </div>
      )}
    </div>
  );
}
