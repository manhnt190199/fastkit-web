/** CSS trang quản trị (phục vụ tại /quan-tri/admin.css — CSP không cho style nội tuyến). */
export const ADMIN_CSS = `
:root{--bg:#f4f6f9;--surface:#fff;--surface2:#f1f4f8;--ink:#0f172a;--muted:#64748b;--line:#e3e8ef;--primary:#ea580c;--primary-soft:#fff3ea;--ok:#16a34a;--ok-soft:#ecfdf3;--err:#dc2626;--err-soft:#fef2f2;--warn:#d97706;--warn-soft:#fffbeb;--info:#2563eb;--info-soft:#eff6ff;--c2:#94a3b8;--side:#0b1220;--side-ink:#cbd5e1;--side-muted:#64748b;--side-hover:#16203a;--shadow:0 1px 2px rgba(15,23,42,.05),0 1px 3px rgba(15,23,42,.06);color-scheme:light dark}
@media (prefers-color-scheme:dark){:root{--bg:#0a0e16;--surface:#111827;--surface2:#172033;--ink:#e5e9f0;--muted:#94a3b8;--line:#232f44;--primary:#fb923c;--primary-soft:#2b1a0e;--ok:#4ade80;--ok-soft:#0d2618;--err:#f87171;--err-soft:#2b1212;--warn:#fbbf24;--warn-soft:#2a200b;--info:#60a5fa;--info-soft:#0f1d36;--c2:#64748b;--side:#060910;--side-hover:#141c2e;--shadow:none}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.5 Inter,system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif}
a{color:var(--primary);text-decoration:none}a:hover{text-decoration:underline}
.ic{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}

/* ── Khung: menu trái + nội dung ── */
.shell{display:grid;grid-template-columns:236px minmax(0,1fr);min-height:100vh}
.side{background:var(--side);color:var(--side-ink);position:sticky;top:0;height:100vh;display:flex;flex-direction:column;padding:16px 12px;overflow-y:auto}
.brand{display:flex;align-items:center;gap:10px;color:#fff;padding:4px 8px 18px;font-weight:700;font-size:15px;line-height:1.15}
.brand:hover{text-decoration:none}
.brand small{display:block;color:var(--side-muted);font-weight:500;font-size:12px}
.logo{display:grid;place-items:center;width:34px;height:34px;border-radius:9px;background:linear-gradient(135deg,#f97316,#c2410c);color:#fff;font-weight:800;font-size:13px;letter-spacing:.02em;flex:none}
.snav{display:flex;flex-direction:column;gap:2px}
.snav .sh{margin:14px 10px 6px;color:var(--side-muted);font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.08em}
.snav a{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;color:var(--side-ink);font-weight:500}
.snav a:hover{background:var(--side-hover);text-decoration:none;color:#fff}
.snav a[aria-current=page]{background:var(--side-hover);color:#fff;box-shadow:inset 3px 0 0 #f97316}
.snav a[aria-current=page] .ic{color:#fb923c}
.snav .cnt{margin-left:auto;background:#7f1d1d;color:#fecaca;border-radius:999px;font-size:11px;padding:0 7px;font-weight:600}
.sfoot{margin-top:auto;padding:14px 10px 0;border-top:1px solid #1e293b;font-size:12px;color:var(--side-muted);display:grid;gap:8px}
.sfoot .who{color:var(--side-ink);word-break:break-all}
.sfoot a{color:var(--side-ink);display:inline-flex;align-items:center;gap:6px}
.sfoot a .ic{width:14px;height:14px}
.sfoot form{margin:0}
.sfoot button{background:transparent;border:1px solid #334155;color:var(--side-ink);min-height:30px;padding:4px 10px;font-weight:500;font-size:12px}
.content{min-width:0;display:flex;flex-direction:column}
.bar{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--line);display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 28px;min-height:64px}
.bar h1{font-size:20px;margin:0;letter-spacing:-.01em}
.bar .sub{color:var(--muted);font-size:12px;margin-top:2px}
.bar-r{margin-left:auto;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
main{padding:22px 28px 64px;width:100%}
@media (max-width:960px){
  .shell{display:block}
  .side{position:sticky;top:0;z-index:10;height:auto;flex-direction:row;align-items:center;gap:8px;padding:8px 10px;overflow:visible}
  .brand{padding:0 6px 0 0}.brand>span:last-child{display:none}
  .snav{flex-direction:row;overflow-x:auto;gap:2px;scrollbar-width:none;flex:1}
  .snav .sh,.snav .cnt{display:none}
  .snav a{padding:7px 9px;white-space:nowrap;font-size:13px}
  .snav a[aria-current=page]{box-shadow:inset 0 -2px 0 #f97316}
  .snav a .t{display:none}.snav a[aria-current=page] .t{display:inline}
  .sfoot{display:none}
  .bar{position:static;padding:12px 16px}
  main{padding:16px 16px 48px}
}

/* ── Khối chung ── */
h2{font-size:14px;font-weight:650;margin:0}
.grid{display:grid;gap:16px}
.g2{grid-template-columns:repeat(auto-fit,minmax(360px,1fr))}
.g3{grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
.g-main{grid-template-columns:minmax(0,2fr) minmax(300px,1fr)}
@media (max-width:1100px){.g-main{grid-template-columns:minmax(0,1fr)}}
@media (max-width:520px){.g2,.g3{grid-template-columns:minmax(0,1fr)}}
.stack{display:grid;gap:16px;align-content:start}
.card{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:16px 18px;min-width:0;box-shadow:var(--shadow)}
.card>h2,.ch{display:flex;align-items:center;gap:8px;margin-bottom:12px}
.ch h2{margin:0}.ch .r{margin-left:auto;font-size:12px;color:var(--muted)}
.sec{margin:26px 0 12px;font-size:12px;font-weight:650;text-transform:uppercase;letter-spacing:.07em;color:var(--muted)}
.muted{color:var(--muted)}.small{font-size:12.5px}
.ok{color:var(--ok)}.err{color:var(--err)}.warn{color:var(--warn)}
hr{border:0;border-top:1px solid var(--line);margin:16px 0}

/* ── KPI ── */
.kpis{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));margin-bottom:16px}
.kpi{display:flex;flex-direction:column;gap:2px;padding:14px 16px}
.kpi .l{color:var(--muted);font-size:12.5px;font-weight:500;display:flex;align-items:center;gap:6px}
.kpi .v{font-size:26px;font-weight:750;letter-spacing:-.02em;font-variant-numeric:tabular-nums;line-height:1.25}
.kpi .s{color:var(--muted);font-size:12px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.kpi .spark{margin-top:6px}
.live-dot{width:8px;height:8px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 3px var(--ok-soft)}
.delta{display:inline-flex;align-items:center;gap:2px;font-weight:600;font-size:11.5px;padding:1px 6px;border-radius:999px;font-variant-numeric:tabular-nums}
.delta.up{color:var(--ok);background:var(--ok-soft)}.delta.down{color:var(--err);background:var(--err-soft)}.delta.flat{color:var(--muted);background:var(--surface2)}

/* ── Trạng thái hệ thống ── */
.health{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));margin-bottom:16px}
.hc{display:flex;gap:10px;align-items:flex-start;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:10px 12px;box-shadow:var(--shadow);min-width:0}
.hc .dot{margin-top:5px}
.hc .k{font-size:12px;color:var(--muted)}
.hc .val{font-weight:650;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.hc .h{font-size:11.5px;color:var(--muted);overflow-wrap:anywhere}
.hc.warn{border-color:color-mix(in srgb,var(--warn) 45%,var(--line));background:var(--warn-soft)}
.hc.crit{border-color:color-mix(in srgb,var(--err) 45%,var(--line));background:var(--err-soft)}
.dot{width:9px;height:9px;border-radius:50%;flex:none;background:var(--c2)}
.dot.ok{background:var(--ok)}.dot.warn{background:var(--warn)}.dot.crit{background:var(--err)}.dot.off{background:var(--c2)}
.pill{display:inline-flex;align-items:center;gap:7px;padding:5px 11px;border-radius:999px;font-size:12.5px;font-weight:600;border:1px solid var(--line);background:var(--surface)}
.pill.ok{color:var(--ok);background:var(--ok-soft);border-color:transparent}
.pill.warn{color:var(--warn);background:var(--warn-soft);border-color:transparent}
.pill.crit{color:var(--err);background:var(--err-soft);border-color:transparent}
.pill:hover{text-decoration:none}
.alerts{display:grid;gap:8px;margin:0 0 16px;padding:0;list-style:none}
.alerts li{display:flex;gap:10px;align-items:flex-start;padding:10px 14px;border-radius:10px;border:1px solid var(--line);background:var(--surface)}
.alerts li.warn{background:var(--warn-soft);border-color:transparent}
.alerts li.crit{background:var(--err-soft);border-color:transparent}
.alerts li .dot{margin-top:6px}

/* ── Bảng ── */
table{width:100%;border-collapse:collapse;font-size:13.5px}
th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--muted);font-weight:600;font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;background:var(--surface2)}
thead th:first-child{border-top-left-radius:8px}thead th:last-child{border-top-right-radius:8px}
tbody tr:hover td{background:color-mix(in srgb,var(--surface2) 60%,transparent)}
tbody tr:last-child td{border-bottom:0}
td.n,th.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
td.wrap{word-break:break-word}
.scroll{overflow-x:auto}
code{font:12.5px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:var(--surface2);padding:1px 5px;border-radius:5px;word-break:break-word}
.meter{display:block;width:100%;height:5px;margin-top:5px}.meter rect{fill:var(--primary);opacity:.75}

/* ── Danh sách hoạt động ── */
.feed{list-style:none;margin:0;padding:0;display:grid}
.feed li{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-bottom:1px solid var(--line);font-size:13px}
.feed li:last-child{border-bottom:0}
.feed .ico{display:grid;place-items:center;width:28px;height:28px;border-radius:8px;background:var(--surface2);color:var(--muted);flex:none}
.feed .ico .ic{width:15px;height:15px}
.feed .ico.ok{background:var(--ok-soft);color:var(--ok)}.feed .ico.err{background:var(--err-soft);color:var(--err)}.feed .ico.info{background:var(--info-soft);color:var(--info)}.feed .ico.warn{background:var(--warn-soft);color:var(--warn)}
.feed .m{min-width:0;flex:1}.feed .m div{overflow-wrap:anywhere}
.feed time{color:var(--muted);font-size:12px;white-space:nowrap}

/* ── Nhãn, nút, form ── */
.badge{display:inline-block;padding:1px 8px;border-radius:999px;font-size:11.5px;font-weight:600;border:1px solid var(--line);white-space:nowrap;background:var(--surface2);color:var(--muted)}
.badge.admin{border-color:transparent;background:var(--primary-soft);color:var(--primary)}
.badge.disabled{border-color:transparent;background:var(--err-soft);color:var(--err)}
.badge.pro{border-color:transparent;background:var(--ok-soft);color:var(--ok)}
.tabs,.seg{display:inline-flex;gap:2px;flex-wrap:wrap;padding:3px;background:var(--surface2);border:1px solid var(--line);border-radius:10px;margin-bottom:16px}
.bar .seg{margin:0}
.tabs a,.seg a{padding:5px 11px;border-radius:7px;color:var(--muted);font-weight:500;font-size:13px}
.tabs a:hover,.seg a:hover{color:var(--ink);text-decoration:none}
.tabs a[aria-current=true],.seg a[aria-current=true]{background:var(--surface);color:var(--ink);box-shadow:var(--shadow);font-weight:600}
form.inline{display:inline-flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0}
.form-stack{display:grid;gap:12px;justify-items:start}
input,select,button{font:inherit;color:inherit}
input[type=text],input[type=search],input[type=email],select{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:6px 10px;min-height:36px}
input:focus-visible,select:focus-visible,button:focus-visible,a:focus-visible{outline:2px solid var(--primary);outline-offset:2px}
button,.btn{background:var(--primary);color:#fff;border:0;border-radius:8px;padding:7px 14px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-height:36px}
.btn:hover{text-decoration:none}
button.secondary,.btn.secondary{background:var(--surface);color:var(--ink);border:1px solid var(--line)}
button.danger{background:var(--err)}
.btn.sm{min-height:30px;padding:4px 10px;font-size:12.5px}
.btn.sm .ic{width:14px;height:14px}
.btn.on{background:var(--ok-soft);color:var(--ok);border-color:transparent}
.flash{padding:10px 14px;border-radius:10px;border:1px solid transparent;color:var(--ok);margin-bottom:16px;background:var(--ok-soft)}
.flash.e{color:var(--err);background:var(--err-soft)}
pre{white-space:pre-wrap;word-break:break-word;background:var(--surface2);padding:12px;border-radius:10px;font-size:13px}
dl.kv{display:grid;grid-template-columns:max-content 1fr;gap:8px 18px;margin:0}
dl.kv dt{color:var(--muted)}dl.kv dd{margin:0;word-break:break-word}
.pager{display:flex;gap:8px;margin-top:12px;align-items:center}
details summary{cursor:pointer;color:var(--muted);font-size:12.5px;margin-top:8px}
.note{color:var(--muted);font-size:12px;margin:10px 0 0}

/* ── Biểu đồ ── */
.chart svg{width:100%;height:auto;display:block}
.chart .b{fill:var(--primary);opacity:.85}
.chart .b.now{opacity:1}
.chart .b2{fill:var(--c2);opacity:.35}
.chart .ln{fill:none;stroke:var(--ink);stroke-width:2;stroke-linejoin:round}
.chart .ln2{fill:none;stroke:var(--c2);stroke-width:2;stroke-dasharray:4 4;stroke-linejoin:round}
.chart .ax{stroke:var(--line)}
.chart text{fill:var(--muted);font-size:11px}
.legend{display:flex;gap:16px;font-size:12.5px;color:var(--muted);margin-top:8px;flex-wrap:wrap}
.legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.legend .l1{background:var(--primary)}.legend .l2{background:var(--ink)}.legend .l3{background:var(--c2)}
.spark{display:block;width:100%;height:34px}
.spark .a{fill:var(--primary);opacity:.12}.spark .l{fill:none;stroke:var(--primary);stroke-width:1.6;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.spark.bad .a{fill:var(--err)}.spark.bad .l{stroke:var(--err)}
.stackbar{display:block;width:100%;height:10px;border-radius:999px;margin:4px 0 12px}
.s0{fill:var(--primary)}.s1{fill:#0ea5e9}.s2{fill:#8b5cf6}.s3{fill:#10b981}.s4{fill:var(--c2)}
.sw{display:inline-block;width:10px;height:10px;border-radius:3px;flex:none}
.sw.s0{background:var(--primary)}.sw.s1{background:#0ea5e9}.sw.s2{background:#8b5cf6}.sw.s3{background:#10b981}.sw.s4{background:var(--c2)}
.split{list-style:none;margin:0;padding:0;display:grid;gap:7px;font-size:13px}
.split li{display:flex;align-items:center;gap:8px}.split li b{margin-left:auto;font-variant-numeric:tabular-nums;font-weight:600}.split li .muted{min-width:44px;text-align:right;font-variant-numeric:tabular-nums}

/* ── Theo dõi (kiểu Grafana) ── */
:root{--tg:#16a34a;--tb:#2563eb;--ty:#ca8a04;--tr:#dc2626;--tp:#9333ea;--to:#ea580c}
@media (prefers-color-scheme:dark){:root{--tg:#73bf69;--tb:#5794f2;--ty:#fade2a;--tr:#f2495c;--tp:#b877d9;--to:#ff9830}}
.t-g{--c:var(--tg)}.t-b{--c:var(--tb)}.t-y{--c:var(--ty)}.t-r{--c:var(--tr)}.t-p{--c:var(--tp)}.t-o{--c:var(--to)}.t-m{--c:var(--c2)}
.tp{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.tp .btn.sm{font-weight:550}
.tp .btn.dis{opacity:.4;pointer-events:none}
.dd{position:relative}
.dd>summary{list-style:none;margin:0;font-size:12.5px;color:var(--ink)}
.dd>summary::-webkit-details-marker{display:none}
.dd[open]>summary{border-color:var(--primary)}
.dd .menu{position:absolute;right:0;top:calc(100% + 6px);z-index:30;width:min(92vw,400px);display:grid;gap:14px;padding:14px;background:var(--surface);border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 32px rgba(15,23,42,.18)}
.dd .menu.narrow{width:200px}
.mh{font-size:11px;font-weight:650;text-transform:uppercase;letter-spacing:.07em;color:var(--muted);margin-bottom:6px}
.qr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px}.qr.one{grid-template-columns:1fr}
.qr a{padding:6px 10px;border-radius:7px;color:var(--ink);font-size:13px}
.qr a:hover{background:var(--surface2);text-decoration:none}
.qr a[aria-current=true]{background:var(--primary-soft);color:var(--primary);font-weight:600}
.menu form{display:grid;gap:8px}
.menu label{display:grid;gap:4px;font-size:12px;color:var(--muted)}
.menu input[type=text]{width:100%;font-variant-numeric:tabular-nums}
.menu .note{margin:0}
.menu button{justify-self:start}
@media (max-width:640px){.dd .menu{position:fixed;left:3vw;right:3vw;top:110px;width:auto}}
.dbar{display:flex;gap:8px 12px;align-items:center;flex-wrap:wrap;margin-bottom:14px}
.dbar .seg{margin:0 8px 0 0}
.stats{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));margin-bottom:16px}
.stat{display:flex;flex-direction:column;min-height:122px;overflow:hidden;padding:12px 14px 0;background:var(--surface);border:1px solid var(--line);border-radius:12px;box-shadow:var(--shadow)}
.stat .sl{color:var(--muted);font-size:12.5px;font-weight:550}
.stat .sv{color:var(--c);font-size:30px;font-weight:750;letter-spacing:-.02em;line-height:1.2;font-variant-numeric:tabular-nums}
.stat .ss{display:flex;gap:6px;align-items:center;flex-wrap:wrap;color:var(--muted);font-size:11.5px;min-height:20px}
.stat .sp{display:block;width:calc(100% + 28px);height:36px;margin:auto -14px 0}
.stat .sp .a{fill:var(--c);opacity:.16}
.stat .sp .l{fill:none;stroke:var(--c);stroke-width:1.6;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.panel{padding:14px 16px 12px}
.ph{display:flex;align-items:baseline;gap:8px;margin-bottom:4px}
.ph .r{margin-left:auto;font-size:12px;color:var(--muted)}
.tsc{overflow-x:auto}
.tsc svg{display:block;width:100%;min-width:620px;height:auto}
.tsc text{fill:var(--muted);font-size:11px;font-variant-numeric:tabular-nums}
.tsc .gy{stroke:var(--line)}
.tsc .gx{stroke:var(--muted)}
.tsc .xl.d,.tsc .dl{fill:var(--ink);font-weight:650}
.tsc .dsep{stroke:var(--muted);stroke-dasharray:3 4;opacity:.55}
.tsc .fut{fill:var(--surface2);opacity:.7}
.tsc .ln{fill:none;stroke:var(--c);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.tsc .ln.dash{stroke-width:1.5;stroke-dasharray:5 4}
.tsc .ar{fill:var(--c);opacity:.15}
.tsc .br{fill:var(--c);opacity:.85}
.tsc .pt{fill:var(--c)}
.hv .hit{fill:transparent}
.hv .cx,.hv .dt,.hv .tip{visibility:hidden}
.hv:hover .cx,.hv:hover .dt,.hv:hover .tip,.hv:focus .cx,.hv:focus .dt,.hv:focus .tip{visibility:visible}
.hv:hover .hit{fill:color-mix(in srgb,var(--ink) 5%,transparent)}
.hv .cx{stroke:var(--muted);stroke-width:1;stroke-dasharray:2 2}
.hv .dt{fill:var(--c);stroke:var(--surface);stroke-width:2}
.tip{pointer-events:none}
.tip .tb{fill:var(--surface);stroke:var(--line);filter:drop-shadow(0 4px 10px rgba(15,23,42,.18))}
.tsc .tip text{fill:var(--ink);font-size:12px}
.tsc .tip .th{font-weight:650}
.tsc .tip .tv{font-weight:650}
.tip .sw{fill:var(--c)}
.lgd{display:flex;gap:6px 18px;flex-wrap:wrap;margin-top:4px;color:var(--muted);font-size:12.5px}
.lgd span{display:inline-flex;align-items:center}
.lgd i{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:7px;background:var(--c)}
.lgd i.bar{width:10px;height:10px;border-radius:3px}
.lgd i.dash{background:repeating-linear-gradient(90deg,var(--c) 0 4px,transparent 4px 7px)}
.lgd b{color:var(--ink);margin-left:6px;font-variant-numeric:tabular-nums}
td .wd{color:var(--muted);font-size:12px;margin-left:6px}
.mt{margin-top:18px}.mt-l{margin-top:16px}
.g4{grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}
@media (min-width:1700px){.kpis{grid-template-columns:repeat(7,minmax(0,1fr))}}

/* ── Đăng nhập ── */
body.lg{display:grid;place-items:center;min-height:100vh;padding:16px;background:radial-gradient(1200px 600px at 10% -10%,var(--primary-soft),transparent),var(--bg)}
main.login{max-width:400px;width:100%;padding:0}
main.login form{display:grid;gap:8px;padding:28px}
main.login h1{font-size:20px;margin:0 0 8px;display:flex;align-items:center;gap:10px}
.accent{color:var(--primary)}
main.login input{width:100%;background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:8px 10px;min-height:42px}
main.login button{margin-top:8px;justify-content:center;min-height:42px}
@media print{.side,.bar-r,.dbar{display:none}.shell{display:block}.hv .tip,.hv .cx,.hv .dt{visibility:hidden}}
`;
