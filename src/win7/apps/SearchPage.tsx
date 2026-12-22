import { art } from "./Archive";
import { WebSite } from "./WebSite";
import React, { useState } from "react";
import { useOS } from "../OSContext";
import { Disk, freeName } from "../cmd/files";
import { destination } from "../storage";
import { blocked } from "../maintenance";
import {
  results,
  rank,
  resolvePage,
  pages,
  home,
  resolveSite,
  address,
  siteUrl,
} from "./search";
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
  const { system, settings, vfs, commitFiles, notify, openApp } = useOS();
  const p = resolvePage(url);
  const site = resolveSite(url);
  const [choice, choose] = useState(-1);
  const [order, sort] = useState(false);
  const [term, set] = useState(p?.q ?? ""),
    [suggest, focus] = useState(false),
    [preview, view] = useState<(typeof pages)[number]>();
  const [menu, show] = useState("");
  const denied = blocked(system, browser);
  const dest = site || pages.find((x) => x.id === p?.doc);
  if (dest && settings.wifiConnected && !denied)
    return (
      <WebSite
        key={dest.id}
        page={dest}
        go={go}
        engine={browser === "ie" ? "baidu" : "google"}
        download={download}
      />
    );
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
  const { engine, q, images, page } = p,
    bd = engine === "baidu",
    front = !q && !images;
  const found = rank(q),
    size = images ? 12 : 6;
  if (order) found.sort((a, b) => (Number(b.id) % 12) - (Number(a.id) % 12));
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
      src={art(bd ? 96 : 99)}
      alt={bd ? "百度" : "Google"}
    />
  );
  function download(item: (typeof pages)[number]) {
    try {
      const d = new Disk(vfs, "folder_downloads"),
        parent = destination(d, d.cwd);
      const n = d.add(
        parent,
        freeName(
          vfs,
          parent.id,
          item.title.replace(/[\\/:*?"<>|]/g, "_") +
            "." +
            item.src.split(".").pop(),
        ),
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
          {bd ? (
            Object.entries({
              新闻: 30,
              hao123: 29,
              地图: "风景",
              视频: "游戏",
              贴吧: 4,
              学术: "WPS",
            }).map(([t, key]) => (
              <a
                key={t}
                onClick={() =>
                  typeof key === "number"
                    ? go(siteUrl(key))
                    : search(key, false)
                }
              >
                {t}
              </a>
            ))
          ) : (
            <>
              <a onClick={() => openApp("mail")}>Gmail</a>
              <a onClick={() => search("", true)}>图片</a>
              <a
                title="Google 应用"
                className="retro-apps"
                onClick={() => show(menu ? "" : "应用")}
              />
            </>
          )}
          <a
            className={bd ? "light" : "retro-more"}
            onClick={() =>
              notify(bd ? "百度" : "Google", "当前无法连接到登录服务器。")
            }
          >
            登录
          </a>
          {bd && (
            <>
              <a className="light" onClick={() => show(menu ? "" : "设置")}>
                设置
              </a>
              <a
                className="retro-more"
                onClick={() => show(menu ? "" : "产品")}
              >
                更多产品
              </a>
            </>
          )}
          {menu && (
            <div className="retro-products">
              <a onClick={() => search("", true)}>图片</a>
              <a onClick={() => search("风景")}>地图</a>
              <a onClick={() => search("天气")}>天气</a>
              <a onClick={() => go(home(bd ? "google" : "baidu"))}>
                {bd ? "Google" : "百度"}
              </a>
            </div>
          )}
        </nav>
      )}
      <header>
        {logo}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (choice >= 0 && tips[choice]) search(tips[choice]);
            else if (term.trim()) search(term);
          }}
        >
          <div className="retro-query">
            <input
              aria-label={bd ? "百度搜索" : "Google 搜索"}
              autoComplete="off"
              value={term}
              onChange={(e) => {
                set(e.target.value);
                choose(-1);
                focus(true);
              }}
              onFocus={() => focus(true)}
              onBlur={() => {
                focus(false);
                choose(-1);
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === "Escape") {
                  focus(false);
                  choose(-1);
                }
                if (tips.length && ["ArrowUp", "ArrowDown"].includes(e.key)) {
                  e.preventDefault();
                  focus(true);
                  choose(
                    (choice + (e.key === "ArrowUp" ? -1 : 1) + tips.length) %
                      tips.length,
                  );
                }
              }}
            />
            <img
              className="retro-voice"
              src={"/edition/shell/" + (bd ? "camera" : "mic") + ".png"}
              alt=""
              title={bd ? "按图片搜索" : "按语音搜索"}
              onClick={() =>
                bd ? search(term, true) : notify("Google", "未检测到麦克风。")
              }
            />
            {suggest && tips.length > 0 && (
              <div className="retro-tips">
                {tips.map((t, i) => (
                  <div
                    key={t}
                    className={i === choice ? "selected" : ""}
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
            {bd ? (
              "百度一下"
            ) : front ? (
              "Google 搜索"
            ) : (
              <span className="retro-lens" aria-label="搜索" />
            )}
          </button>
          {!bd && front && (
            <button
              type="button"
              onClick={() => {
                const first = rank(term)[0];
                if (first) go(address(first));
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
          {bd ? (
            <>
              <img src="/edition/shell/qr.png" alt="手机百度" />
              <b>手机百度</b>
              <div>
                <u>把百度设为主页</u>　　<u>关于百度</u>　　<u>About Baidu</u>
                　　<u>百度推广</u>
              </div>
              <div>
                ©2016 Baidu　<u>使用百度前必读</u>　<u>意见反馈</u>
                　京ICP证030173号　　京公网安备11000002000001号
              </div>
            </>
          ) : (
            <>
              <span>广告　　 商务　　 Google 大全</span>
              <span>
                隐私权　　 条款　　{" "}
                <a onClick={() => show(menu ? "" : "应用")}>设置</a>
              </span>
            </>
          )}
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
            <a onClick={() => go(siteUrl(30))}>新闻</a>
            <a onClick={() => go(siteUrl(29))}>更多 ▾</a>
            <a onClick={() => sort(!order)}>
              {order ? "按时间排序 ▾" : "搜索工具"}
            </a>
          </div>
          {!images && found.length > 0 && (
            <aside className="retro-related">
              <strong>{bd ? "相关图片" : q + "的图片搜索结果"}</strong>
              <div>
                {found.slice(0, 4).map((x) => (
                  <img
                    key={x.id}
                    src={preview?.id === x.id ? undefined : x.src}
                    onClick={() => view(x)}
                  />
                ))}
              </div>
              <a onClick={() => search(q, true)}>更多{q}图片 ›</a>
              <strong>{bd ? "搜索热点" : "相关搜索"}</strong>
              {hot.slice(0, 6).map((v, i) => (
                <p key={i}>
                  <i>{i + 1}</i>
                  <a onClick={() => search(v, false)}>{v}</a>
                </p>
              ))}
            </aside>
          )}
          <article className={images ? "photo-results" : ""}>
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
                <p>没有找到与“{q}”相符的结果。请检查拼写，或尝试其他关键词。</p>
              )}
              <div className={images ? "retro-grid" : ""}>
                {found.slice(start, start + size).map((x) =>
                  images ? (
                    <div key={x.id} onClick={() => view(x)}>
                      <img src={preview?.id === x.id ? undefined : x.src} />
                      <small>{x.title}</small>
                    </div>
                  ) : (
                    <section key={x.id}>
                      <a title={address(x)} onClick={() => go(address(x))}>
                        {x.title}
                      </a>
                      {!bd && (
                        <div className="retro-domain">{x.domain}/　▾</div>
                      )}
                      <div>
                        <span className="retro-date">
                          2016年12月{(Number(x.id) % 12) + 1}日 -{" "}
                        </span>
                        {q
                          ? x.body.split(q).map((part, i) => (
                              <React.Fragment key={i}>
                                {i > 0 && <em>{q}</em>}
                                {part}
                              </React.Fragment>
                            ))
                          : x.body}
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
          </article>
        </>
      )}
      {preview && (
        <div className="retro-view" onClick={() => view(undefined)}>
          <img src={preview.src} />
          <div>
            {preview.title}　
            <a onClick={() => go(address(preview))}>访问网页</a>　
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
