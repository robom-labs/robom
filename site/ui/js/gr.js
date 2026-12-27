(() => {
  const f1 = (v) => +v.toFixed(1), VW = 350, S_fs = () => !!(window.S ? window.S.fs : typeof S !== "undefined" && S.fs);
  const NM = { walk: ["달리기와 걷기", "뛰는 시간을 조금씩 늘려요"], run: ["이어 뛰기", "쉬지 않고 이어 뛰어요"], far: ["거리 늘리기", "오래 달리기를 늘려요"], easy: ["편하게 쌓기", "편하게와 오래로 바탕을 쌓아요"], hill: ["힘 기르기", "언덕과 꾸준히로 힘을 길러요"], fast: ["속도 올리기", "빠르게 달려 속도를 올려요"], race: ["대회 페이스", "대회 때 속도를 몸에 익혀요"], end: ["가볍게", "줄여서 힘을 모아요"] };
  const ORD = ["walk", "run", "far", "easy", "hill", "fast", "race", "end"], at = (k) => ORD.indexOf(k);
  const hd = (w) => w.R.some((r) => r.g === "r" || r.fin) ? "race" : w.R.some((r) => r.g === "f") ? "fast" : w.R.some((r) => r.g === "h") ? "hill" : "";
  function stages(D, W, p) {
    const nov = P9.novice(p), n = W.length, K = [], lt = !nov && (p.wk || 0) >= 50;
    W.forEach((w, i) => {
      const q = K[i - 1], R = w.R, g = R.map((r) => r.g);
      const rc = g.includes("r") || R.some((r) => r.fin);
      let k;
      if (w.xt && q) k = q;
      else if (w.t || i === n - 1 && n > 3) k = rc && i < n - 1 && p.dist >= 21 && p.aim !== "go" && !K.includes("race") ? "race" : "end";
      else if (nov) k = w.ez && q || (g.includes("w") ? "walk" : p.aim === "go" ? "run" : "far");
      else k = rc ? "race" : g.includes("f") ? "fast" : g.includes("h") ? "hill" : g.includes("t") && (!q || q === "easy") ? "hill" : q || "easy";
      if (q && at(k) < at(q)) k = q;
      if (lt && w.ez && k === q && at(k) > 3 && !g.includes({ hill: "h", fast: "f", race: "r" }[k]) && W[i + 1] && !W[i + 1].t) {
        const z = hd(W[i + 1]);
        if (at(z) > at(k)) k = z;
      }
      K.push(k);
    });
    return mk(one(K, 0, p));
  }
  const one = (K, from, p) => {
    const n = K.length;
    for (let i = from; i < n; i++) {
      const k = K[i], b = K[i - 1], f = K[i + 1] && K[i + 1] !== "end" ? K[i + 1] : null;
      if (k === "end" || b === k || K[i + 1] === k || k === "race" && p && p.dist >= 21) continue;
      if (at(k) > 3 && (!b || at(b) < 4)) {
        if (f) K[i] = f;
        else if (i - 1 > from && K[i - 2] === b && K[i - 3] === b) K[i - 1] = k;
        continue;
      }
      if (b || f) K[i] = !b || f && K[i + 2] !== f ? f : b;
    }
    return K;
  };
  const mk = (K) => {
    const S2 = [];
    K.forEach((k, i) => {
      const s = S2[S2.length - 1];
      if (s && s.k === k) s.b = i;
      else S2.push({ k, a: i, b: i, n: NM[k][0], d: NM[k][1] });
    });
    return S2;
  };
  const sig = (W) => W.map((w) => (w.t ? "T" : "") + (w.ez ? "z" : "") + w.R.map((r) => r.g + (r.fin ? "F" : "")).sort().join("")).join();
  function keep(pr, W, F, now) {
    const n = W.length, sk = sig(W);
    if (pr.sg && pr.sk === sk && now != null) return pr.sg.map(([k, a2, b]) => ({ k, a: a2, b, n: NM[k][0], d: NM[k][1] }));
    const ex = (S3) => {
      const K2 = [];
      S3.forEach((s) => {
        for (let i = s.a; i <= s.b; i++) K2[i] = s.k;
      });
      return K2;
    }, K = ex(F), G = pr.sg;
    let S2 = F;
    if (G && now != null) {
      const O = ex(G.map(([k, a2, b]) => ({ k, a: a2, b })));
      for (let i = 0; i < n; i++) {
        if (i <= now) K[i] = O[i] || K[i];
        else if (W[i].xt || at(K[i]) < at(K[i - 1])) K[i] = K[i - 1];
      }
      S2 = mk(one(K, now + 1, pr.p));
    }
    pr.sk = sk;
    pr.sg = S2.map((s) => [s.k, s.a, s.b]);
    return S2;
  }
  const MG = { pk: [0.667, 0.222], rt: [[0.667, 0.222], [0.63, 0.283], [0.602, 0.345], [0.59, 0.4], [0.572, 0.455], [0.543, 0.505], [0.505, 0.555], [0.455, 0.605], [0.405, 0.65], [0.345, 0.7], [0.29, 0.755], [0.235, 0.81]] };
  const SEL = {}, FL = 0.535, TT = 0.56, TB = 0.218;
  const NO = ["M446 539Q447 515 447 490Q474 492 501 494Q501 420 501 352Q483 350 466 347Q468 332 471 318Q484 317 493 315Q502 312 509 307Q522 309 534 309Q550 393 559 495Q581 494 601 493Q603 518 605 542Z", "M434 537Q434 520 435 503Q467 477 491 453Q513 429 524 408Q533 388 531 370Q530 360 527 353Q523 346 518 342Q512 339 505 338Q496 337 489 342Q481 347 473 355Q463 339 454 323Q470 311 482 307Q494 302 509 304Q522 306 533 313Q546 320 556 334Q567 348 573 368Q578 388 574 409Q568 432 555 454Q540 477 522 497Q531 495 543 494Q554 493 562 493Q583 492 604 491Q606 516 608 542Z", "M516 549Q495 548 479 543Q462 537 450 527Q438 518 429 506Q443 488 458 470Q469 482 482 491Q495 499 509 500Q521 500 529 497Q538 494 542 487Q546 480 546 471Q545 460 540 452Q535 444 522 439Q509 434 485 433Q485 411 486 390Q504 391 514 388Q524 385 528 378Q531 371 530 363Q529 351 523 345Q517 339 508 338Q499 337 492 341Q484 344 474 352Q465 334 458 318Q472 310 484 306Q495 303 508 304Q522 306 533 312Q546 318 556 329Q566 341 572 360Q576 376 572 389Q567 403 552 411Q552 412 552 413Q564 417 574 425Q584 433 591 445Q598 456 601 473Q603 496 593 514Q582 531 562 541Q541 550 516 549Z", "M535 545Q533 471 529 397Q528 386 527 371Q527 356 526 346Q525 346 525 346Q522 355 519 364Q516 374 512 384Q500 407 487 431Q547 434 603 432Q606 455 610 478Q523 481 430 473Q431 451 433 429Q478 361 509 307Q529 309 549 310Q577 416 590 543Z", "M518 549Q497 548 481 543Q464 537 451 527Q439 518 429 506Q443 489 458 471Q464 479 472 485Q480 491 489 495Q499 499 508 500Q521 500 529 496Q538 491 542 482Q546 473 545 460Q544 441 534 430Q524 420 510 419Q501 419 494 421Q488 423 478 429Q466 419 454 409Q464 349 475 302Q515 308 552 310Q560 328 566 347Q537 347 505 344Q504 363 503 382Q509 380 514 379Q518 379 524 379Q541 380 556 388Q571 396 582 413Q594 429 599 457Q602 485 593 506Q582 527 563 539Q542 550 518 549Z", "M531 550Q513 549 496 541Q479 532 465 516Q452 499 445 473Q439 446 442 410Q447 376 457 354Q467 334 478 322Q489 312 499 308Q509 304 520 306Q533 307 545 313Q557 319 567 328Q563 342 556 356Q551 351 543 346Q535 341 528 341Q518 340 511 346Q503 352 498 368Q493 385 492 416Q492 450 497 469Q502 488 511 496Q520 504 529 504Q537 504 543 500Q549 495 553 486Q556 477 555 462Q554 448 550 440Q545 432 539 429Q533 425 525 425Q517 424 508 429Q499 434 492 448Q491 428 490 408Q496 399 503 394Q511 388 519 386Q526 383 532 384Q549 384 563 392Q577 400 588 416Q599 433 603 460Q607 487 599 507Q590 527 572 539Q554 550 531 550Z", "M481 542Q483 511 487 485Q491 458 498 434Q505 410 514 388Q522 367 533 346Q494 343 455 337Q460 317 465 300Q514 308 559 310Q565 323 571 336Q564 358 559 378Q553 400 550 424Q546 449 545 478Q543 508 543 545Z", "M524 549Q499 548 479 539Q459 528 448 512Q437 495 438 474Q439 458 445 446Q451 434 461 426Q470 418 481 413Q481 412 481 411Q468 399 462 383Q456 367 459 349Q462 332 471 321Q479 311 491 307Q501 303 514 305Q526 306 537 312Q548 318 557 329Q567 341 572 358Q575 368 574 378Q573 387 569 395Q565 404 559 410Q559 410 559 411Q570 417 579 426Q588 435 595 448Q602 460 604 478Q606 497 598 514Q588 530 570 540Q551 550 524 549ZM532 395Q537 387 539 378Q540 369 539 361Q538 353 534 347Q531 341 527 338Q522 335 516 335Q509 334 504 339Q499 343 499 355Q499 364 503 371Q507 378 514 384Q522 390 532 395ZM525 507Q533 507 540 504Q547 501 550 494Q554 488 553 478Q553 469 549 463Q545 457 539 451Q533 446 524 441Q516 436 505 431Q498 438 494 449Q489 460 489 472Q489 482 494 490Q498 498 507 502Q515 507 525 507Z"];
  const no = (n) => `<svg viewBox="0 0 1000 777" aria-hidden="true"><path d="${NO[n - 1] || ""}"/></svg>`;
  const rdg = (y) => {
    const L = MG.rt;
    let k = 0;
    while (k < L.length - 2 && L[k + 1][1] < y) k++;
    const a2 = L[k], b = L[k + 1], t = Math.max(-0.2, Math.min(1.6, (y - a2[1]) / (b[1] - a2[1])));
    return a2[0] + (b[0] - a2[0]) * t;
  };
  function scene(D, k) {
    const S2 = D.st, m = S2.length, big = S_fs(), low = innerHeight < 745, mk2 = D.now == null, ROW = big ? 56 : mk2 ? low ? 35 : m > 3 ? 41 : 43 : low ? m > 3 ? 37 : 42 : m > 3 ? 43 : 50, PY = big ? 104 : mk2 ? low ? 61 : 64 : low ? 80 : 86, PX = 196, T = PY + (low || mk2 ? 13 : 18), rl = D.time && !mk2 && D.L[0] ? 1 : 0, H = T + ROW * m + (mk2 ? 8 : big ? 30 : 26), TX = big ? 208 : !D.nv && S2.some((s, i) => i < m - 1 && D.fmt(D.L[s.b + 1]).length > 6) ? 208 : 222;
    const y1 = T + ROW * (m - 0.5), SZ = Math.max(big ? 540 : 470, (y1 - PY) / 0.42), ox = PX - MG.pk[0] * SZ, oy = PY - MG.pk[1] * SZ, on = (y) => [rdg((y - oy) / SZ) * SZ + ox, y], yy = (i) => T + ROW * (m - i - 0.5);
    const now = D.now == null ? null : Math.min(D.n - 1, Math.floor(D.now)), ci = now == null ? -1 : S2.findIndex((s) => now >= s.a && now <= s.b), sel = Math.min(m - 1, SEL[k] ?? (ci < 0 ? 0 : ci));
    const wait = !!D.wait, bt = Math.min(H + 4, y1 + ROW * 0.8), tz = (on_) => (on_ ? 62 : 48) * (low || ROW < 40 ? 0.88 : 1), arc = (i, a2, b) => {
      const P = [], e = yy(i) + 15 - tz(a2) * TB;
      let y = i ? yy(i - 1) + 12 - tz(b) * TT : Math.min(H - 2, bt), l = 0, q = null;
      for (; ; ) {
        const p = on(y);
        if (q) l += Math.hypot(p[0] - q[0], p[1] - q[1]);
        P.push([...p, l]);
        q = p;
        if (y <= e) break;
        y = Math.max(e, y - 1);
      }
      return P;
    }, at_ = (P, v) => {
      let k2 = 1;
      while (k2 < P.length - 1 && P[k2][2] < v) k2++;
      const a2 = P[k2 - 1], b = P[k2], t = (v - a2[2]) / (b[2] - a2[2] || 1);
      return [a2[0] + (b[0] - a2[0]) * t, a2[1] + (b[1] - a2[1]) * t];
    }, len = (P) => P[P.length - 1][2], R_ = 2.7;
    const zig = (P, n) => {
      if (!cells || len(P) / n >= 4.4) return P;
      const y0 = P[0][1], y1_ = P[P.length - 1][1], mk_ = (k2, w = 1) => {
        const V = [];
        for (let j = 0; j <= k2; j++) {
          const q = on(y0 + (y1_ - y0) * j / k2);
          V.push([q[0] + (j === 0 || j === k2 ? 0 : (j % 2 ? 14 : -5) * w), q[1]]);
        }
        const o2 = [[...V[0], 0, 1]];
        for (let j = 1; j < V.length; j++) {
          const a2 = V[j - 1], b = V[j], d = Math.hypot(b[0] - a2[0], b[1] - a2[1]), l = o2[o2.length - 1][2], m2 = Math.ceil(d);
          for (let t = 1; t <= m2; t++) o2.push([a2[0] + (b[0] - a2[0]) * t / m2, a2[1] + (b[1] - a2[1]) * t / m2, l + d * t / m2, t === m2 ? 1 : 0]);
        }
        o2.z = 1;
        return o2;
      }, mx = Math.max(2, Math.floor((y0 - y1_) / 5));
      let r = P;
      for (let k2 = 2; k2 <= mx; k2++) {
        r = mk_(k2);
        if (len(r) / n >= 4.4) break;
      }
      for (let w = 1.2; w < 1.7 && len(r) / n < 4.4; w += 0.2) r = mk_(mx, w);
      return r;
    };
    const cells = S2.some((s, i) => len(arc(i, 1, 1)) / (s.b - s.a + 1) < R_ * 2 * 1.3);
    const AR = S2.map((s, i) => zig(arc(i, i === sel, i - 1 === sel), s.b - s.a + 1)), ny = now == null ? null : now >= S2[ci].b ? yy(ci) : at_(AR[ci], len(AR[ci]) * (now - S2[ci].a + 1) / (S2[ci].b - S2[ci].a + 1))[1];
    const pc = (v, q) => +(v / q * 100).toFixed(3) + "%", st = `width:${pc(SZ, VW)};left:${pc(ox, VW)};top:${pc(oy, H)}`;
    let o = "";
    o += `<image href="img/mt_flag.webp" x="${PX - 2}" y="${PY - 29}" height="33" width="${f1(33 * FL)}"/>`;
    const line = (a2, b) => {
      const L = [];
      for (let y = a2; y < b; y += 3) L.push(on(y).map(f1).join(" "));
      L.push(on(b).map(f1).join(" "));
      return "M" + L.join("L");
    }, far_ = wait || now != null;
    o += `<path d="${line(PY + 3, cells ? yy(m - 1) : bt)}" class="mrl ${far_ ? "off" : ""}"/>`;
    if (!cells && !wait) o += `<path d="${line(ny ?? PY + 3, bt)}" class="mrl2"/>${ny == null ? "" : `<path d="${line(ny, bt)}" class="mrl"/>`}`;
    if (!cells) {
      const a2 = yy(sel), b = sel ? yy(sel - 1) : bt, c = wait ? bt : ny ?? a2;
      if (c < b || sel <= ci) o += `<path d="${line(Math.max(a2, c), b)}" class="msl"/>`;
      if (c > a2 + 1) o += `<path d="${line(a2, c)}" class="msl dsh"/>`;
    }
    S2.forEach((s, i) => {
      const n = s.b - s.a + 1, P = AR[i], L = len(P), u = L / n, gp = Math.min(2, Math.max(P.z ? 1.5 : 1.3, u * 0.3)), pt = (a2, b) => "M" + [at_(P, a2), ...P.filter((q) => q[2] > a2 + 0.6 && q[2] < b - 0.6 && (q[3] || !P.z && !(Math.round(q[2] * 2) % 5))), at_(P, b)].map((q) => f1(q[0]) + " " + f1(q[1])).join("L"), wd = P.z ? 3.2 : 3.8 + 1.8 * Math.min(1, (P[0][1] - PY) / (y1 - PY)), ct = (j) => {
        let v = j * u;
        if (P.z && j && j < n) {
          for (const q of P) if (q[3] && Math.abs(q[2] - v) < gp / 2 + 0.15) {
            v = q[2] + (v < q[2] ? -1 : 1) * (gp / 2 + 0.15);
            break;
          }
        }
        return v;
      };
      if (cells) o += `<path d="${pt(0, L)}" class="mcs" stroke-width="${f1(wd + (P.z ? 2 : 3))}"/>`;
      for (let j = 0; j < n; j++) {
        const w = s.a + j, l = !wait && (now == null || w <= now), rt = !l && i <= sel;
        if (cells) o += `<path d="${pt(ct(j) + (j ? gp / 2 : 0), ct(j + 1) - (j < n - 1 ? gp / 2 : 0))}" stroke-width="${f1(rt ? P.z ? 2 : 2.6 : wd)}" class="mbd cel ${l ? "" : "off"} ${rt ? "rt" : i === sel ? "sl" : ""}"/>`;
        else {
          const [x, y] = at_(P, (j + 0.5) * u);
          o += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${R_}" class="mbd ${l ? "" : "off"}"/>`;
        }
      }
    });
    const fin = !D.time && !D.go && D.dk, bt_ = fin ? D.dk : D.unk || D.fmt(D.time || D.go ? D.L[D.n] : D.end), fe = fin && !D.unk ? `예상 ${D.fmt(D.end)}` : "";
    o += `<text x="18" y="${big ? 34 : 30}" class="mx1">${mk2 || !D.time ? `${D.n}주 뒤${D.wk ? " 한 주에" : D.go ? " 이어서" : fin ? " 완주" : ""}` : "이대로면"}</text><text x="16" y="${big ? 84 : 71}" class="mx2 ${bt_.length > 6 ? "lg" : ""}">${bt_}</text>`;
    const sh_ = D.time ? Math.round(D.L[D.n]) - Math.round(D.b) : 0;
    if (sh_ > 15) o += `<text x="18" y="${big ? 108 : 93}" class="msm mgap">목표까지 ${gap(sh_)}</text>`;
    if (fe) o += `<text x="18" y="${big ? 108 : 93}" class="msm">${fe}</text>`;
    S2.forEach((s, i) => {
      const y = yy(i), [x] = on(y), w = s.a === s.b ? `${s.a + 1}주` : `${s.a + 1}~${s.b + 1}주`, v = i === m - 1 || D.nv ? "" : D.fmt(D.L[s.b + 1]), dn = !wait && (ci < 0 || i <= ci), nm = s.n, on_ = i === sel, tw = tz(on_), lw = v && !on_ && big && v.length > 5, sub = on_ || !v ? w : `<tspan class="mvl">${v}</tspan>${lw ? "" : `<tspan dx="${big ? 5 : 6}" ${big ? 'class="mwk"' : ""}>${w}</tspan>`}`, tx2 = TX + (big ? 15 : 12);
      o += `<g class="gst ${v.length > (big ? 5 : 6) ? "ln" : ""} ${dn ? "" : "far"} ${on_ ? "on" : ""}" ${a_(i)} role="button" tabindex="0" aria-pressed="${on_}" aria-label="${i + 1}단계 ${s.n}, ${w}${v ? ", " + v : ""}"><rect y="${f1(y - ROW / 2)}" x="60" width="${VW - 60}" height="${ROW}" fill="transparent"/>${on_ ? `<rect x="${TX - 10}" y="${f1(y - ROW / 2 + 2)}" width="${VW - TX + 2}" height="${ROW - 4}" rx="12" class="mhl"/>` : ""}<path d="M${f1(x + tw / 2 + 2)} ${f1(y + 3)}H${TX - 14}" class="mld"/><g class="tpp"><ellipse cx="${f1(x)}" cy="${f1(y + 8)}" rx="${f1(tw * 0.55)}" ry="${f1(tw * 0.2)}" class="mgl"/><image href="img/mt_t${dn ? 1 : on_ && !wait ? 2 : 0}.webp" x="${f1(x - tw / 2)}" y="${f1(y + 14 - tw * 0.777)}" width="${f1(tw)}" height="${f1(tw * 0.777)}"/><path transform="translate(${f1(x - tw / 2)} ${f1(y + 14 - tw * 0.777)}) scale(${+(tw / 1e3).toFixed(4)})" class="mno" d="${NO[i] || ""}"/></g><text x="${TX - 3}" y="${f1(y - (big ? 7 : 3))}" class="mnn">${i + 1}</text><text x="${tx2}" y="${f1(y - (big ? 7 : 3))}" class="mnm">${nm}</text><text x="${tx2}" y="${f1(y + (big ? 14 : 12.5))}" class="msm">${sub}</text></g>`;
    });
    if (rl) {
      const [x, y] = on(bt);
      o += `<g class="mst0"><circle cx="${f1(x)}" cy="${f1(y - 3)}" r="4"/><text x="${f1(x + 11)}" y="${f1(y + 3)}">시작 ${D.fmt(D.L[0])}</text></g>`;
    }
    if (ny != null) {
      let [x, y] = on(ny);
      const q = ci;
      if (q >= 0) {
        const c = on(yy(q)), t = (q === sel ? 58 : 46) * (low ? 0.9 : 1);
        x = c[0] - t / 2 - 3;
        y = c[1] - 2;
      }
      const ns = rl && bt - y < 48, ar = q >= 0 || ns;
      if (ns && q < 0) x -= 9;
      y = Math.min(y, H - 12);
      x = Math.max(x, ns ? 18 : (q >= 0 ? 10 : 13) + (big ? 44 : 40));
      o += `<g class="mpn">${ar ? `<path d="M${f1(x + 1)} ${f1(y)}l-7-5v10z" class="mpt"/>` : `<circle cx="${f1(x)}" cy="${f1(y)}" r="6.500"/>`}${ns || q < 0 && S2.some((_, i) => yy(i) > ny && yy(i) - ny < (big ? 46 : 32)) ? "" : `<text x="${f1(x - (q >= 0 ? 10 : 13))}" y="${f1(y + 5)}" text-anchor="end">지금</text>`}</g>`;
    }
    return `<div class="mt9 ${big ? "bigf" : ""}" style="aspect-ratio:${VW}/${H}"><i class="mstr"></i><i class="msun" style="left:${pc(PX + 70, VW)};top:${pc(PY + ROW, H)}"></i><img class="mfar" src="img/mt_far.webp" alt="" style="${st}"><i class="mcl c2" style="top:${pc(PY + ROW * 0.7, H)}"></i><img class="mnr" src="img/mt_near.webp" alt="" style="${st}"><i class="mcl c1"></i><i class="mscr"></i><svg class="gxs gr" viewBox="0 0 ${VW} ${H}" role="group" aria-label="${D.n}주 동안 ${S2.map((s) => s.n).join(", ")} 차례로 ${bt_}까지">${o}</svg></div>`;
  }
  const cntS = (D, s) => {
    try {
      const pr = T9.pr9(D.pid);
      let a2 = 0, b = 0, c = 0;
      for (let w = s.a; w <= s.b; w++) T9.its(pr, w).forEach(({ k, x }) => {
        if (x.k === "run" && T9.hit(pr, x) && !x.sk) {
          b++;
          if (x.done) a2++;
          else if (k >= TODAY) c++;
        }
      });
      return [a2, b, c];
    } catch (e) {
      return null;
    }
  };
  const gap = (v) => {
    v = Math.round(v);
    const m = Math.floor(v / 60), x = v % 60;
    return (m ? m + "분" : "") + (x ? (m ? " " : "") + x + "초" : "");
  };
  const rg = (a2, b, u) => a2 === b ? a2 + u : `${Math.min(a2, b)}~${Math.max(a2, b)}${u}`;
  const rws = (D, w) => {
    const q = wk9_(D, w);
    return q ? q[0] : D.W[w].R.map((r) => r.lg && D.W[w].lm ? { ...r, m: D.W[w].lm } : r);
  };
  const tx = (r) => {
    try {
      const x = { ...r, k: "run" }, q = T9.sg9(x);
      if (!q) return null;
      let t = q.rep && q.pair ? `${q.pair[0].t} ${q.rep}회` : "";
      if (!(r.i && r.i.v)) {
        const k = T9.key9(x).split(", ")[0];
        if (/\d[번회]$/.test(k)) t = k;
      }
      const nm = { t: "꾸준히", r: "대회 페이스" }[r.g];
      if (nm) return [nm, t || Math.round(q.L[1].m) + "분"];
      const m = /^(.+) (\d+[번회])$/.exec(t);
      return m ? [m[1], m[2]] : null;
    } catch (e) {
      return null;
    }
  };
  const top_n = (R, g, n) => {
    const M = /* @__PURE__ */ new Map();
    R.filter((r) => r.g === g).map(tx).filter(Boolean).forEach((t) => {
      const k = t.join("|");
      M.set(k, (M.get(k) || 0) + 1);
    });
    return [...M].map((e, i) => [...e, i]).sort((a2, b) => b[1] - a2[1] || a2[2] - b[2]).slice(0, n).sort((a2, b) => a2[2] - b[2]).map((e) => e[0].split("|"));
  };
  function doing(D, s) {
    const R = [];
    for (let w = s.a; w <= s.b; w++) rws(D, w).forEach((r) => R.push(r));
    const G = { hill: "h", fast: "f", race: "r", walk: "w" }[s.k], o = [], put = (L) => {
      if (L.length === 2 && L[0][0] === L[1][0]) {
        const q = L.map((t) => /^(\d+)[번회]$/.exec(t[1])).map((m) => m && +m[1]);
        o.push(q[0] && q[1] ? `${L[0][0]} ${Math.min(...q)}~${Math.max(...q)}회` : `${L[0].join(" ")}, ${L[1][1]}`);
      } else L.forEach((t) => o.push(t.join(" ")));
    };
    if (s.k === "end") {
      const z = R.find((r) => r.g === "z"), y = R.find((r) => r.g === "y");
      return z || y ? `줄여서 힘을 모으고 ${z ? "기록 재기" : "대회"}` : "줄여서 힘을 모아요";
    }
    if (G === "w") {
      const w = R.find((r) => r.g === "w"), t = w && wlk(w);
      return t ? t.replace(/, \d+번$/, "") + "부터" : s.d;
    }
    if (G) put(top_n(R, G, 2));
    if (G === "r" && o.length < 2) {
      const f = R.filter((r) => r.fin).map(wlk).find((t) => /^끝 /.test(t));
      if (f) o.push("오래 " + f);
    }
    if (o.length < 2) put(top_n(R, "t", 1));
    const l = R.filter((r) => r.lg).map((r) => r.m);
    if (o.length < 2 && l.length) o.push(`오래 ${rg(Math.min(...l), Math.max(...l), "분")}`);
    return o.join(", ") || s.d;
  }
  function card(D, k) {
    const S2 = D.st, m = S2.length, now = D.now == null ? null : Math.min(D.n - 1, Math.floor(D.now)), ci = now == null ? -1 : S2.findIndex((s2) => now >= s2.a && now <= s2.b), i = Math.min(m - 1, SEL[k] ?? (ci < 0 ? 0 : ci)), s = S2[i], w = s.a === s.b ? `${s.a + 1}주` : `${s.a + 1}~${s.b + 1}주`, A0 = D.L[s.a], B0 = D.L[s.b + 1], same = D.nv || D.fmt(A0) === D.fmt(B0), W = D.W.slice(s.a, s.b + 1).map((_, j) => ({ R: rws(D, s.a + j) })), T = W.map((q) => q.R.reduce((z, r) => z + r.m, 0)), c = now == null || i > ci ? null : cntS(D, s), h = GX.hm;
    const bg = S_fs(), wb = `<button ${ac("grw9", i)}>주마다${ic("right", 16)}</button>`, lo = Math.min(...T), hi = Math.max(...T), nR = Math.max(...W.map((q) => q.R.length));
    const st = now == null || i !== ci ? "" : "지금";
    const nx = S2[i + 1], to = c && i === ci && nx && c[2] ? `${c[2]}번 더 하면 ${nx.n}` : "";
    const Q = W.flatMap((q) => q.R.map((r) => r.m)), q0 = Math.min(...Q), q1 = Math.max(...Q), sm = q1 - q0 <= 15, one_ = `한 번 <b>${rg(q0, q1, "분")}</b>, 주 ${nR}회`, all_ = `주 ${nR}회, 총 <b>${lo === hi ? h(hi) : `${h(lo)} ~ ${h(hi)}`}</b>`;
    return `<div class="gsc" data-i="${i}"><div class="gsh"><i>${i + 1}</i><b>${s.n}</b><span>${st ? st + ", " : ""}${w}</span></div><p>${doing(D, s)}</p><div class="gsr">${same ? sm ? `<small>한 번</small><b>${rg(q0, q1, "분")}</b>` : `<small>한 주 모두</small><b>${h(hi)}</b>` : `${D.time || D.go ? `<b class="fr">${D.fmt(A0)}</b>${ic("right", 18)}` : "<small>한 번에</small>"}<b>${D.fmt(B0)}${D.go && i === m - 1 ? " 완주" : ""}</b>`}${bg ? "" : wb}</div><div class="gsk">${c && c[1] && (c[0] || !to) ? `<span><b>${c[1]}번 중 ${c[0]}번</b> 했어요</span>` : c && c[1] ? "" : same ? `<span>주 ${nR}번${sm || lo === hi ? "" : `, <b>${h(lo)}</b>${s.k === "end" ? "까지 줄여요" : "부터 늘려요"}`}</span>` : `<span>${sm ? one_ : all_}</span>`}${to ? `<span>${to}</span>` : ""}${bg ? wb : ""}</div></div>`;
  }
  const nxr = (D) => !D.next ? "" : ((b) => D.fin ? `<button class="gnx" ${ac("sgn9", D.pid)}>${b}${ic("right", 18)}</button>` : `<div class="gnx">${b}</div>`)(`<svg viewBox="0 0 34 20" width="34" height="20" aria-hidden="true"><path d="M1 19 12 4l6 8 4-5 11 12z"/></svg><span>다음 산</span>${D.next.slice(0, 3).map((v) => `<b>${D.fmt(v)}</b>`).join(ic("right", 16))}`);
  function road(D, k = "g") {
    return scene(D, k) + card(D, k) + nxr(D);
  }
  const ac = (...q) => {
    try {
      return a(...q);
    } catch (e) {
      return "";
    }
  }, a_ = (i) => ac("gmc9", i);
  window.GR = { no, stages, road, SEL, keep, sig, scene, cntS, doing };
  const box = (e) => e && e.closest && e.closest(".gx9r") || document.querySelector(".gx9r");
  A.gmc9 = (i, e) => {
    const el = box(e), k = el && el.dataset.gr, D = k && GX.store[k];
    if (!D) return;
    SEL[k] = +i;
    const t = document.createElement("div");
    t.innerHTML = road(D, k);
    el.querySelector(".mt9 svg").replaceWith(t.querySelector(".mt9 svg"));
    el.querySelector(".gsc").replaceWith(t.querySelector(".gsc"));
    const c = el.querySelector(".gsc");
    let v = c.parentElement;
    while (v && !(v.scrollHeight > v.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(v).overflowY))) v = v.parentElement;
    if (v) {
      const q = (c.querySelector("p") || c).getBoundingClientRect(), b = innerHeight - (k === "new" ? 74 : 16);
      if (q.bottom > b) v.scrollBy({ top: q.bottom - b, behavior: "smooth" });
    }
  };
  const wk9_ = (D, w) => {
    try {
      const pr = D.pid != null && T9.pr9(D.pid);
      if (!pr) return null;
      const q = T9.wcnt(pr, w);
      if (!q || !q[1]) return null;
      const R = T9.its(pr, w).filter((z) => z.x.k === "run" && !z.x.sk).map(({ x }) => ({ ...x, g: x.g || "e", m: T9.mn9(x) }));
      return R.length ? [R, q[1], q[2]] : null;
    } catch (e) {
      return null;
    }
  };
  const wlk = (r) => {
    try {
      return T9.key9({ ...r, k: "run" });
    } catch (e) {
      return P9.NM[r.g];
    }
  };
  A.grw9 = (i, e) => {
    const el = box(e), D = el && GX.store[el.dataset.gr];
    if (!D) return;
    const s = D.st[+i];
    sheet(`<div class="gsw"><h2>${+i + 1}단계, ${s.n}</h2><p class="b">${s.d}</p><div class="gsl">${D.W.slice(s.a, s.b + 1).map((w, j) => {
      const j_ = s.a + j, q = wk9_(D, j_), R = q ? q[0] : w.R, T = q ? q[2] : R.reduce((q2, r) => q2 + r.m, 0), n = q ? q[1] : R.length, N0 = [...new Set(R.slice().sort((a2, b) => P9.hard(b.g) - P9.hard(a2.g)).map((r) => r.g === "w" ? wlk(r) : r.lg && r.g === "l" ? `오래 ${r.m}분` : P9.NM[r.g]))], N = N0.length > 1 ? N0.filter((x) => x !== P9.NM.e) : N0;
      return `<div class="${D.now === s.a + j ? "on" : ""}"><b>${s.a + j + 1}주차</b><span>${N.join(", ")}</span><i>${n}회, ${GX.hm(T)}</i></div>`;
    }).join("")}</div></div>`);
  };
})();
