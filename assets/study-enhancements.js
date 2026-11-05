(function () {
  "use strict";

  const questions = window.__FINAL_SBAS_QUESTIONS__ || [];
  if (!questions.length) return;
  const questionById = new Map(questions.map((question) => [Number(question.id), question]));
  const appRoot = document.getElementById("app");
  const progressStorageKey = "final-sbas-progress-v1";
  const originalBookProgressStorageKey = "final-sbas-original-book-progress-v1";
  const sessionAutosaveStorageKey = "final-sbas-session-autosave-v1";
  const studySessionsStorageKey = "final-sbas-study-sessions-v1";
  const timerChoices = [5, 10, 15, 30, 60, 90, 120, 150, 180];
  const topicLabels = {
    "ANATOMY / EQUIPMENT": "Anatomy & Equipment",
    OPTHAL: "Ophthalmology",
    PROFESIONALISM: "Professionalism",
    STATISTIC: "Statistics",
    "ORTHOPEDIC / TRAUMA": "Orthopaedics & Trauma",
    "PSY / MRI": "Psychiatry & MRI",
  };
  const preferredBookFiles = [
    "Final FRCA- 300 SBAs.pdf",
    "anaesthesia-single-best-answer-mcqs-in-pdf-free.pdf",
    "SBAs for the Final FRCA.pdf",
    "get through final frca.pdf",
    "Practice SBA Final FRCA.pdf",
  ];

  const style = document.createElement("style");
  style.id = "standalone-enhancement-styles";
  style.textContent = `
    .mode-card { cursor: pointer; }
    .mode-card:focus-visible { outline: 3px solid var(--teal, #0e766e); outline-offset: 4px; }
    .mode-card.original-book-tone { --card-accent: #5f756d; }
    .mode-card.original-book-tone::before { background: #e7eeeb; }
    .mode-card.original-book-tone .mode-number { color: #5f756d; }
    .explanation-image-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 1rem; margin-top: 1.25rem; }
    .explanation-image-grid img { display: block; width: 100%; height: auto; max-height: 680px; object-fit: contain; border: 1px solid #dfe5e3; border-radius: 14px; background: #fff; }
    .mock-timer-panel .timer-builder-controls { display: grid; grid-template-columns: minmax(0, 1fr) minmax(150px, 220px); align-items: end; gap: 1rem; }
    .timer-select { display: grid; gap: .35rem; font-weight: 700; color: #283b3a; }
    .timer-select select { width: 100%; min-height: 44px; border: 1px solid #bdcac7; border-radius: 10px; padding: .65rem .75rem; background: white; color: #182625; font: inherit; }
    .session-timer { display: grid; min-width: 142px; gap: .15rem; padding: .72rem 1rem; border: 1px solid #cbd8d5; border-radius: 14px; background: #f7fbfa; text-align: center; }
    .session-timer small { color: #596c69; font-size: .72rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
    .session-timer strong { color: #174f4b; font-variant-numeric: tabular-nums; font-size: 1.4rem; line-height: 1.1; }
    .session-timer.is-urgent { border-color: #d86a5e; background: #fff4f2; }
    .session-timer.is-urgent strong { color: #a53329; }
    .question-nav .session-timer { min-width: 0; margin: 0 0 12px; padding: .65rem .75rem; }
    .question-nav > .primary-button,
    .question-nav > .secondary-button { margin-top: 12px; }
    .navigator-toggle { display: none; border: 0; border-radius: 999px; padding: .45rem .7rem; background: #e9f2f0; color: #174f4b; font: inherit; font-size: 11px; font-weight: 800; cursor: pointer; }
    .site-footer .footer-inner { flex-wrap: wrap; }
    .site-footer .footer-inner > p { max-width: 680px; line-height: 1.65; }
    .site-footer .footer-verse { font-family: Georgia, "Times New Roman", serif; font-style: italic; line-height: 1.75; }
    .copy-question { min-height: 32px; border: 1px solid var(--line, #d8dfd9); border-radius: 999px; padding: 4px 10px; background: #fff; color: var(--teal-dark, #0d5149); font: inherit; font-size: 10px; font-weight: 800; letter-spacing: 0; text-transform: none; cursor: pointer; }
    .question-kicker > .copy-question:first-of-type { margin-left: auto; }
    .copy-question:hover, .copy-explanation:hover { border-color: #78a69e; background: #f0f8f6; }
    .copy-question[data-copy-state="success"], .copy-explanation[data-copy-state="success"] { border-color: #68a27d; background: var(--green-soft, #e2f2e8); color: var(--green, #26734f); }
    .copy-question[data-copy-state="error"], .copy-explanation[data-copy-state="error"] { border-color: #d58f86; background: var(--red-soft, #fae7e4); color: var(--red, #a94238); }
    .explanation-copy-row { display: flex; justify-content: flex-end; margin: .65rem 0 1rem; }
    .copy-explanation { min-height: 40px; }
    .source-acknowledgement { flex: 1 0 100%; max-width: none !important; margin: 0 !important; border-top: 1px solid rgba(255, 255, 255, .14); padding-top: 16px; color: #adbbb4; font-family: Arial, Helvetica, sans-serif; font-size: 11px !important; font-style: normal; line-height: 1.65; text-align: left !important; }

    .performance-dashboard { overflow: hidden; padding: 0; border: 1px solid #d8e1de; border-radius: 26px; background: #fff; box-shadow: 0 20px 54px rgba(23, 44, 42, .1); }
    .performance-dashboard .progress-card-heading { display: flex; align-items: center; gap: 24px; margin: 0; padding: clamp(24px, 4vw, 38px); border-bottom: 1px solid #dfe7e4; background: linear-gradient(120deg, #f9fcfb 0%, #eef7f5 62%, #f4f8f6 100%); }
    .performance-dashboard .progress-card-heading .eyebrow { margin-bottom: 7px; color: #61736f; letter-spacing: .12em; }
    .performance-dashboard .progress-card-heading h2 { margin: 0; color: #173f3b; font-size: clamp(25px, 3.2vw, 36px); line-height: 1.15; }
    .performance-dashboard .status-dot { display: none; }
    .performance-hero-metrics { display: grid; grid-template-columns: repeat(2, minmax(110px, 1fr)); gap: 10px; margin-left: auto; }
    .performance-hero-metric { display: grid; min-width: 120px; gap: 2px; padding: 13px 16px; border: 1px solid rgba(23, 118, 109, .15); border-radius: 15px; background: rgba(255, 255, 255, .72); }
    .performance-hero-metric strong { color: #128379; font-size: clamp(24px, 3vw, 34px); font-variant-numeric: tabular-nums; line-height: 1; }
    .performance-hero-metric span { color: #657672; font-size: 12px; font-weight: 800; }
    .performance-dashboard .coverage-block { display: grid; gap: 15px; margin: 0; padding: clamp(22px, 3.5vw, 32px) clamp(20px, 4vw, 38px); border-bottom: 1px solid #e2e8e6; }
    .dashboard-section-heading, .dashboard-section-title { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
    .dashboard-section-heading > div, .dashboard-section-title > div { display: flex; align-items: center; gap: 9px; }
    .dashboard-section-heading strong, .dashboard-section-title strong { color: #244440; font-size: 15px; }
    .dashboard-section-heading small, .dashboard-section-title small { color: #74837f; font-weight: 700; }
    .dashboard-icon { display: inline-grid; width: 26px; height: 26px; place-items: center; border-radius: 8px; background: #e6f3f0; color: #17766d; font-weight: 900; }
    .performance-dashboard .coverage-label { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
    .performance-dashboard .coverage-label strong { color: #183f3b; font-size: clamp(17px, 2.4vw, 22px); }
    .performance-dashboard .coverage-label span { color: #17766d; font-weight: 850; }
    .performance-dashboard .coverage-track { height: 11px; overflow: hidden; border-radius: 999px; background: #e6ecea; }
    .performance-dashboard .coverage-track > span { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #17766d, #24a095); box-shadow: 0 0 0 1px rgba(14, 118, 110, .04); transition: width .45s ease; }
    .performance-dashboard .mode-coverage { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; }
    .performance-dashboard .mode-coverage > span { border: 1px solid #e0e7e4; background: #f8faf9; }
    .performance-snapshot-title { padding: 24px clamp(20px, 4vw, 38px) 0; }
    .performance-dashboard .performance-grid { grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)); gap: 12px; margin: 0; padding: 16px clamp(20px, 4vw, 38px) 30px; border-bottom: 1px solid #e2e8e6; }
    .performance-dashboard .performance-grid > div { position: relative; overflow: hidden; min-height: 126px; border: 1px solid #dfe7e4; border-radius: 16px; background: #fbfcfc; }
    .performance-dashboard .performance-grid > div::before { position: absolute; inset: 0 0 auto; height: 4px; background: #9caaa6; content: ""; }
    .performance-dashboard .performance-grid > div[data-performance-band="strong"]::before { background: #17998e; }
    .performance-dashboard .performance-grid > div[data-performance-band="developing"]::before { background: #d79a28; }
    .performance-dashboard .performance-grid > div[data-performance-band="focus"]::before { background: #d85c58; }
    .performance-dashboard .performance-grid > div > strong { font-variant-numeric: tabular-nums; }
    .performance-dashboard .performance-grid > div[data-performance-band="strong"] > strong { color: #13887f; }
    .performance-dashboard .performance-grid > div[data-performance-band="developing"] > strong { color: #a76e08; }
    .performance-dashboard .performance-grid > div[data-performance-band="focus"] > strong { color: #bd4945; }
    .performance-dashboard .performance-grid > .is-header-source { display: none; }
    .topic-performance { padding: 26px clamp(20px, 4vw, 38px) 30px; border-bottom: 1px solid #e2e8e6; }
    .topic-performance-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px 16px; margin-top: 16px; }
    .topic-performance-item { display: grid; gap: 9px; width: 100%; padding: 14px; border: 1px solid #dfe7e4; border-radius: 15px; background: #fbfcfc; color: inherit; text-align: left; font: inherit; cursor: pointer; }
    .topic-performance-item:hover, .topic-performance-item:focus-visible { border-color: #75a69f; background: #f3faf8; transform: translateY(-1px); }
    .topic-performance-item:focus-visible { outline: 3px solid #8fc1ba; outline-offset: 2px; }
    .topic-performance-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
    .topic-performance-head strong { min-width: 0; overflow-wrap: anywhere; color: #294844; font-size: 14px; }
    .topic-performance-head b { flex: 0 0 auto; color: #17766d; font-variant-numeric: tabular-nums; }
    .topic-performance-meta { display: flex; align-items: center; justify-content: space-between; gap: 10px; color: #74837f; font-size: 11px; font-weight: 750; }
    .topic-performance-meta span:last-child { color: #17766d; }
    .topic-performance-track { height: 7px; overflow: hidden; border-radius: 999px; background: #e7eceb; }
    .topic-performance-track span { display: block; height: 100%; border-radius: inherit; background: #17998e; }
    .topic-performance-item[data-performance-band="developing"] .topic-performance-track span { background: #d79a28; }
    .topic-performance-item[data-performance-band="focus"] .topic-performance-track span { background: #d85c58; }
    .dashboard-review-title { padding: 24px clamp(20px, 4vw, 38px) 12px; }
    .performance-dashboard .review-queue-row { width: calc(100% - clamp(40px, 8vw, 76px)); margin: 0 clamp(20px, 4vw, 38px) 24px; border-color: #c9ddd8; background: linear-gradient(100deg, #edf8f5, #f8fbfa); }
    .performance-dashboard .progress-reset { width: calc(100% - clamp(40px, 8vw, 76px)); margin: 0 clamp(20px, 4vw, 38px) 10px; }
    .performance-dashboard > .microcopy { margin: 0; padding: 0 clamp(20px, 4vw, 38px) 28px; color: #75837f; }
    .assessment-trend-card .trend-value { display: flex; align-items: baseline; gap: 8px; }
    .assessment-trend-card .trend-value strong { margin: 0; }
    .assessment-trend-card .trend-value b { color: #60726d; font-size: 12px; }
    .assessment-sparkline { height: 34px; display: flex; align-items: end; gap: 4px; margin-top: 10px; }
    .assessment-sparkline span { width: 8px; min-height: 3px; height: calc(var(--score, 0) * .32px); max-height: 32px; border-radius: 999px 999px 3px 3px; background: #8fb9b2; }
    .assessment-sparkline span:last-child { background: #17766d; }
    .learning-activity { padding: 24px clamp(20px, 4vw, 38px) 28px; border-bottom: 1px solid #e2e8e6; }
    .learning-activity-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 14px; }
    .learning-activity-item { display: grid; gap: 2px; border: 1px solid #e0e7e4; border-radius: 14px; padding: 13px 14px; background: #f8faf9; }
    .learning-activity-item strong { color: #244440; font-size: 20px; font-variant-numeric: tabular-nums; }
    .learning-activity-item span { color: #74837f; font-size: 11px; font-weight: 750; }
    .topic-readiness-bars { display: grid; gap: 6px; }
    .topic-readiness-row { display: grid; grid-template-columns: 72px minmax(0, 1fr) 38px; gap: 8px; align-items: center; color: #74837f; font-size: 10px; font-weight: 750; }
    .topic-readiness-row > b { color: #51645f; font-size: 10px; text-align: right; font-variant-numeric: tabular-nums; }
    .topic-readiness-track { height: 6px; overflow: hidden; border-radius: 999px; background: #e7eceb; }
    .topic-readiness-track > span { display: block; height: 100%; border-radius: inherit; background: #17998e; }
    .topic-readiness-track.coverage > span { background: #7f9e97; }
    .topic-performance-item[data-performance-band="developing"] .topic-readiness-track.assessment > span { background: #d79a28; }
    .topic-performance-item[data-performance-band="focus"] .topic-readiness-track.assessment > span { background: #d85c58; }
    .topic-performance-item[data-performance-band="neutral"] .topic-readiness-track.assessment > span { background: #aebbb7; }
    .topic-status { color: #60726d; }
    .topic-performance-item[data-performance-band="strong"] .topic-status { color: #17766d; }
    .topic-performance-item[data-performance-band="developing"] .topic-status { color: #9a6b15; }
    .topic-performance-item[data-performance-band="focus"] .topic-status { color: #b24f49; }
    .topic-performance-head b.is-insufficient { color: #8a9894; }
    .performance-dashboard .review-queue-row small { line-height: 1.5; }
    .mode-card.blue::before { background: #e5edf7; }
    .mode-card.blue .mode-number { color: #315d91; }
    .mode-card.original-book-tone h3, .mode-card.original-book-tone .card-link { color: #263a34; }
    .about-question-bank { display: grid; grid-template-columns: minmax(170px, .45fr) minmax(0, 1.55fr); gap: 18px 30px; margin-bottom: 54px; padding: clamp(22px, 3.5vw, 32px); border: 1px solid #d9e2df; border-radius: 22px; background: linear-gradient(120deg, #f8fbfa, #f2f6f4); }
    .about-question-bank .eyebrow { margin-bottom: 6px; }
    .about-question-bank h2 { margin: 0; color: #173f3b; font-family: Georgia, "Times New Roman", serif; font-size: clamp(22px, 3vw, 30px); font-weight: 500; line-height: 1.2; }
    .about-question-bank p { margin: 0; color: #5d6e6a; line-height: 1.72; }

    html, body { width: 100%; max-width: 100%; overflow-x: hidden; }
    #app, .site-shell, main, .page-width, .session-page, .session-layout,
    .question-list, .question-card, .question-card > *, .options, .option,
    .explanation-panel, .explanation-panel > *, .result-summary, .result-copy,
    .mock-builder, .builder-panel, .topic-grid, .set-grid, .book-grid,
    .progress-section, .progress-card, .progress-card-wide { min-width: 0; max-width: 100%; }
    .page-width, .session-page, .header-inner { box-sizing: border-box; }
    fieldset.options { width: 100%; min-inline-size: 0; }
    .question-card { overflow: hidden; }
    .question-card h2, .question-kicker, .question-source, .book-question-source,
    .option-text, .answer-feedback, .original-explanation-text, .original-source-meta,
    .source-line, .explanation-panel p, .result-copy, .builder-panel,
    .topic-title, .topic-meta, .book-card, .paper-card { overflow-wrap: anywhere; word-break: normal; }
    .question-kicker > *, .option > *, .question-actions > *, .explanation-heading > *,
    .builder-step > *, .topic-checklist label > *, .review-queue-row > *,
    .continue-card > * { min-width: 0; }
    .answer-feedback { min-width: 0; }
    .question-visual, .question-visual figure, .explanation-image-grid,
    .original-source-card { width: 100%; min-width: 0; max-width: 100%; }
    .question-visual img, .explanation-panel img, .original-source-card img,
    video, canvas, svg { display: block; max-width: 100%; height: auto; }
    .source-data-table, .sba-table-wrapper { display: block; width: 100%; min-width: 0; max-width: 100%; overflow-x: auto; overscroll-behavior-inline: contain; -webkit-overflow-scrolling: touch; }
    .source-data-table table, .sba-clinical-table { width: max-content; min-width: 100%; max-width: none; }
    .source-data-table th, .source-data-table td, .sba-clinical-table th,
    .sba-clinical-table td { white-space: normal; overflow-wrap: anywhere; }
    button, input, select, textarea { max-width: 100%; }
    button { white-space: normal; }
    pre, code { max-width: 100%; white-space: pre-wrap; overflow-wrap: anywhere; }

    #original-book-app { min-height: 100vh; background: var(--paper, #f7f4ee); color: var(--ink, #172c2a); }
    #study-topic-app { min-height: 100vh; background: var(--paper, #f7f4ee); color: var(--ink, #172c2a); }
    #study-topic-app .book-page { padding-bottom: 4rem; }
    #study-topic-app .book-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 1rem; }
    #study-topic-app .book-card,
    #study-topic-app .paper-card { display: grid; align-content: start; gap: .7rem; min-height: 210px; padding: 1.35rem; border: 1px solid #d7dfdc; border-radius: 18px; background: white; box-shadow: 0 8px 24px rgba(23, 44, 42, .06); }
    #study-topic-app .book-card { width: 100%; text-align: left; color: inherit; font: inherit; cursor: pointer; }
    #study-topic-app .book-card:hover,
    #study-topic-app .book-card:focus-visible { transform: translateY(-2px); border-color: #6e9690; box-shadow: 0 12px 28px rgba(23, 44, 42, .1); }
    #study-topic-app .book-card:focus-visible { outline: 3px solid #6da69f; outline-offset: 3px; }
    #study-topic-app .book-card small,
    #study-topic-app .paper-card small { color: #657672; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; }
    #study-topic-app .book-card strong,
    #study-topic-app .paper-card h2 { color: #173f3b; font-family: Georgia, "Times New Roman", serif; font-size: 1.25rem; line-height: 1.25; }
    #study-topic-app .book-card span,
    #study-topic-app .paper-card p { color: #52635f; line-height: 1.55; }
    #study-topic-app .book-card b { margin-top: auto; color: #176b63; }
    #study-topic-app .paper-card .primary-button { margin-top: auto; }
    #study-topic-app .book-setup { display: grid; gap: 1.2rem; padding: 1.4rem; border: 1px solid #d6dfdc; border-radius: 18px; background: white; }
    #study-topic-app .mode-choice-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .8rem; }
    #study-topic-app .mode-choice { position: relative; display: grid; gap: .35rem; padding: 1rem; border: 1px solid #cdd9d6; border-radius: 14px; cursor: pointer; }
    #study-topic-app .mode-choice:has(input:checked) { border-color: #17766d; box-shadow: inset 0 0 0 1px #17766d; background: #f1faf8; }
    #study-topic-app .mode-choice input { position: absolute; top: .85rem; right: .85rem; }
    #study-topic-app .mode-choice strong { padding-right: 1.3rem; color: #173f3b; }
    #study-topic-app .mode-choice small { color: #647570; line-height: 1.45; }
    #study-topic-app .setup-actions { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 1rem; }
    #study-topic-app .setup-actions .timer-select { min-width: min(100%, 220px); }
    #study-topic-app .topic-set-card { gap: 1rem; min-height: 310px; }
    #study-topic-app .topic-set-actions { display: grid; gap: .65rem; margin-top: auto; }
    #study-topic-app .topic-mode-button { display: flex; min-height: 52px; align-items: center; justify-content: space-between; gap: .75rem; width: 100%; padding: .72rem .85rem; border: 1px solid #bfcfcb; border-radius: 12px; background: #f8fbfa; color: #173f3b; text-align: left; font: inherit; cursor: pointer; }
    #study-topic-app .topic-mode-button strong { font-size: .92rem; }
    #study-topic-app .topic-mode-button span { color: #62736f; font-size: .75rem; font-weight: 700; text-align: right; }
    #study-topic-app .topic-mode-button:hover { border-color: #17766d; background: #f0f8f6; }
    #study-topic-app .topic-mode-button:focus-visible,
    #study-topic-app .topic-timed-row select:focus-visible { outline: 3px solid #6da69f; outline-offset: 2px; }
    #study-topic-app .topic-mode-button.study { border-color: #6caaa2; background: #eff9f7; }
    #study-topic-app .topic-mode-button.test { border-color: #bea66e; background: #fcf8ed; }
    #study-topic-app .topic-mode-button.timed { border-color: #9f8ab9; background: #f7f3fb; }
    #study-topic-app .topic-timed-row { display: grid; grid-template-columns: minmax(105px, .72fr) minmax(0, 1.28fr); gap: .55rem; }
    #study-topic-app .topic-timed-row select { min-height: 52px; width: 100%; padding: .65rem .7rem; border: 1px solid #c7d2cf; border-radius: 12px; background: white; color: #283b3a; font: inherit; font-size: .82rem; }
    #original-book-app .book-page { padding-bottom: 4rem; }
    #original-book-app .book-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 255px), 1fr)); gap: 1rem; }
    #original-book-app .book-card,
    #original-book-app .paper-card { display: grid; align-content: start; gap: .7rem; min-height: 210px; padding: 1.35rem; border: 1px solid #d7dfdc; border-radius: 18px; background: white; box-shadow: 0 8px 24px rgba(23, 44, 42, .06); }
    #original-book-app .book-card { width: 100%; text-align: left; color: inherit; font: inherit; cursor: pointer; }
    #original-book-app .book-card:hover,
    #original-book-app .book-card:focus-visible { transform: translateY(-2px); border-color: #6e9690; box-shadow: 0 12px 28px rgba(23, 44, 42, .1); }
    #original-book-app .book-card:focus-visible { outline: 3px solid #6da69f; outline-offset: 3px; }
    #original-book-app .book-card small,
    #original-book-app .paper-card small { color: #657672; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; }
    #original-book-app .book-card strong,
    #original-book-app .paper-card h2 { color: #173f3b; font-family: Georgia, "Times New Roman", serif; font-size: 1.25rem; line-height: 1.25; }
    #original-book-app .book-card span,
    #original-book-app .paper-card p { color: #52635f; line-height: 1.55; }
    #original-book-app .book-card b { margin-top: auto; color: #176b63; }
    #original-book-app .paper-card { min-height: 230px; }
    #original-book-app .paper-card .primary-button { margin-top: auto; }
    #original-book-app .book-setup { display: grid; gap: 1.2rem; padding: 1.4rem; border: 1px solid #d6dfdc; border-radius: 18px; background: white; }
    #original-book-app .mode-choice-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .8rem; }
    #original-book-app .mode-choice { position: relative; display: grid; gap: .35rem; padding: 1rem; border: 1px solid #cdd9d6; border-radius: 14px; cursor: pointer; }
    #original-book-app .mode-choice:has(input:checked) { border-color: #17766d; box-shadow: inset 0 0 0 1px #17766d; background: #f1faf8; }
    #original-book-app .mode-choice input { position: absolute; top: .85rem; right: .85rem; }
    #original-book-app .mode-choice strong { padding-right: 1.3rem; color: #173f3b; }
    #original-book-app .mode-choice small { color: #647570; line-height: 1.45; }
    #original-book-app .setup-actions { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 1rem; }
    #original-book-app .setup-actions .timer-select { min-width: min(100%, 220px); }
    #original-book-app .book-session-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; }
    #original-book-app .book-session-toolbar .session-counts { display: flex; flex-wrap: wrap; gap: .6rem; }
    #original-book-app .book-session-toolbar .session-counts span { padding: .55rem .75rem; border-radius: 999px; background: #edf3f1; color: #425754; font-weight: 800; }
    #original-book-app .book-question-source { flex-basis: 100%; color: #687975; font-size: .78rem; line-height: 1.45; }
    #original-book-app .book-explanation { margin-top: 1rem; padding: 1.25rem; border-radius: 16px; background: #f7faf9; border: 1px solid #d6e0dd; }
    #original-book-app .book-explanation h3 { margin: 0 0 .3rem; font-family: Georgia, "Times New Roman", serif; }
    #original-book-app .book-explanation .source-line { margin: 0 0 1rem; color: #667773; font-size: .86rem; }
    #original-book-app .book-explanation p { line-height: 1.72; }
    #original-book-app .book-result { margin-bottom: 1.4rem; }
    #original-book-app .book-result-links { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .8rem; margin-top: 1rem; }
    #original-book-app .book-result-links > div { padding: .85rem; border-radius: 12px; background: #f3f6f5; }
    #original-book-app .book-result-links strong { display: block; margin-bottom: .45rem; }
    #original-book-app .book-result-links button { min-width: 34px; min-height: 34px; margin: .15rem; border: 1px solid #cbd7d4; border-radius: 8px; background: white; cursor: pointer; }
    #original-book-app .book-result-links .correct { border-top: 3px solid #2b8a64; }
    #original-book-app .book-result-links .wrong { border-top: 3px solid #c45145; }
    #original-book-app .book-result-links .unanswered { border-top: 3px solid #a77b2f; }
    #original-book-app .book-submit-panel { position: sticky; bottom: .75rem; z-index: 10; display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 1rem; padding: 1rem; border: 1px solid #cbd8d5; border-radius: 16px; background: rgba(255, 255, 255, .96); box-shadow: 0 10px 30px rgba(23, 44, 42, .12); backdrop-filter: blur(8px); }
    #original-book-app .book-submit-panel span { color: #596b67; }
    #original-book-app .source-data-table { overflow-x: auto; }

    @media (min-width: 781px) {
      html, body { overflow-x: clip; }
      .session-layout { align-items: start; }
      .question-nav.floating-ready {
        position: sticky !important;
        top: 94px;
        z-index: 30;
        align-self: start;
        max-height: calc(100vh - 112px);
        overflow: hidden;
        border-color: #b8cac6;
        box-shadow: 0 16px 34px rgba(16, 43, 40, .14);
        scrollbar-gutter: stable;
      }
      .question-nav.floating-ready .question-palette {
        max-height: calc(100vh - 330px);
        overflow-y: auto;
        overscroll-behavior: contain;
      }
    }

    @media (max-width: 780px) {
      .performance-dashboard .progress-card-heading { align-items: stretch; flex-direction: column; padding: 22px 18px; }
      .performance-hero-metrics { width: 100%; margin-left: 0; }
      .performance-hero-metric { min-width: 0; }
      .performance-dashboard .coverage-block { padding: 22px 18px; }
      .performance-snapshot-title, .dashboard-review-title { padding-inline: 18px; }
      .performance-dashboard .performance-grid { grid-template-columns: 1fr; padding-inline: 18px; }
      .performance-dashboard .performance-grid > div { min-height: 0; }
      .topic-performance { padding-inline: 18px; }
      .topic-performance-grid { grid-template-columns: 1fr; }
      .learning-activity-grid { grid-template-columns: 1fr; }
      .performance-dashboard .review-queue-row, .performance-dashboard .progress-reset { width: calc(100% - 36px); margin-inline: 18px; }
      .performance-dashboard > .microcopy { padding-inline: 18px; }
      .about-question-bank { grid-template-columns: 1fr; margin-bottom: 38px; padding: 22px 18px; }
      .page-width, .session-page { width: calc(100% - 16px); }
      .header-inner { width: 100%; min-height: 0; flex-wrap: wrap; gap: 8px 12px; padding: 9px 10px; }
      .brand { min-width: 0; }
      .main-nav { order: 2; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(max-content, 1fr); width: 100%; max-width: 100%; overflow-x: auto; justify-content: stretch; border-radius: 13px; }
      .main-nav button { min-height: 40px; padding-inline: 10px; white-space: nowrap; }
      .breadcrumbs { max-width: 100%; overflow-x: auto; padding-bottom: 3px; }
      .breadcrumbs ol { width: max-content; min-width: 100%; flex-wrap: nowrap; }
      .page-heading h1, .session-heading h1 { font-size: clamp(30px, 9vw, 44px); overflow-wrap: anywhere; }
      .hero-copy h1 { font-size: clamp(38px, 11.5vw, 56px); overflow-wrap: anywhere; }
      .mock-timer-panel .timer-builder-controls,
      #original-book-app .mode-choice-grid,
      #study-topic-app .mode-choice-grid,
      #original-book-app .book-result-links { grid-template-columns: 1fr; }
      #original-book-app .setup-actions,
      #study-topic-app .setup-actions,
      #original-book-app .book-session-toolbar,
      #original-book-app .book-submit-panel { align-items: stretch; flex-direction: column; }
      #original-book-app .setup-actions .primary-button,
      #study-topic-app .setup-actions .primary-button,
      #original-book-app .book-submit-panel .primary-button { width: 100%; }
      .session-page { padding-bottom: calc(180px + env(safe-area-inset-bottom)); }
      .session-layout { display: block; }
      .question-list { width: 100%; }
      .question-card > h2 { font-size: 18px; line-height: 1.55; }
      .question-kicker { align-items: flex-start; letter-spacing: .04em; }
      .option { grid-template-columns: 34px minmax(0, 1fr); gap: 10px; width: 100%; }
      .option-letter { width: 34px; height: 34px; }
      .option-tag { grid-column: 2; justify-self: start; }
      .question-actions { align-items: stretch; }
      .question-actions > button { min-height: 44px; }
      .answer-feedback { flex-basis: 100%; }
      .explanation-heading, .submit-panel, .result-summary { min-width: 0; }
      .explanation-grid, .result-groups, .performance-grid, .mode-coverage { grid-template-columns: 1fr; }
      .set-card-actions { display: grid; grid-template-columns: 1fr; }
      .set-card-actions button { width: 100%; }
      .mock-builder, .builder-panel, .range-field, .topic-checklist { width: 100%; min-width: 0; }
      .range-field { grid-template-columns: 1fr; }
      .range-field input { width: 100%; min-width: 0; }
      .segmented-control { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); width: 100%; border-radius: 14px; }
      .topic-checklist label { grid-template-columns: auto minmax(0, 1fr) auto; min-width: 0; }
      .question-nav.floating-ready {
        position: fixed;
        inset: auto 12px calc(10px + env(safe-area-inset-bottom)) 12px;
        z-index: 80;
        width: auto;
        max-height: min(58vh, 430px);
        padding: 11px;
        overflow: hidden;
        border-color: #adc3be;
        border-radius: 18px;
        background: rgba(255, 255, 255, .97);
        box-shadow: 0 18px 44px rgba(16, 43, 40, .24);
        backdrop-filter: blur(12px);
      }
      .question-nav.floating-ready .question-nav-heading { margin: 0; min-height: 38px; gap: 8px; }
      .question-nav.floating-ready .question-nav-heading > span { margin-left: auto; }
      .question-nav.floating-ready:not(.is-open) { cursor: pointer; touch-action: manipulation; }
      .navigator-toggle { display: inline-flex; align-items: center; justify-content: center; }
      .question-nav.floating-ready:not(.is-open) .question-palette,
      .question-nav.floating-ready:not(.is-open) .palette-key { display: none; }
      .question-nav.floating-ready.is-open .question-palette { display: grid; grid-template-columns: repeat(7, minmax(34px, 1fr)); max-height: min(30vh, 230px); margin-top: 10px; overflow-y: auto; }
      .question-nav.floating-ready .question-palette button { min-width: 40px; min-height: 40px; touch-action: manipulation; }
      .question-nav.floating-ready.is-open .palette-key { display: grid; grid-template-columns: repeat(3, 1fr); margin: 10px 0 0; }
      .question-nav.floating-ready .session-timer { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 8px 0 0; padding: .5rem .7rem; text-align: left; }
      .question-nav.floating-ready .session-timer strong { font-size: 1.18rem; }
      .question-nav.floating-ready > .primary-button,
      .question-nav.floating-ready > .secondary-button { min-height: 42px; margin-top: 9px; }
      .book-submit-panel { display: none !important; }
      .mock-builder { gap: 14px; }
      .mock-builder .builder-panel { padding: 18px 16px; }
      .topic-mix { overflow-x: auto; flex-wrap: nowrap; padding-bottom: 6px; }
      #original-book-app .book-grid { grid-template-columns: 1fr; }
      #study-topic-app .book-grid { grid-template-columns: 1fr; }
      #original-book-app .book-card,
      #original-book-app .paper-card,
      #study-topic-app .book-card,
      #study-topic-app .paper-card { min-height: 0; padding: 1.1rem; }
      #study-topic-app .topic-set-card { min-height: 0; }
      #study-topic-app .topic-mode-button { min-height: 50px; }
      #original-book-app .book-session-toolbar { margin-bottom: 18px; }
      #original-book-app .book-result { margin-bottom: 1rem; }
      #original-book-app .book-explanation { padding: 1rem; }
      .site-footer .footer-inner > p { max-width: none; text-align: left; }
      .source-acknowledgement { width: 100%; }
    }

    @media (max-width: 430px) {
      .performance-dashboard { padding: 0; border-radius: 20px; }
      .performance-hero-metrics { gap: 8px; }
      .performance-hero-metric { padding: 12px; }
      .performance-hero-metric strong { font-size: 25px; }
      .dashboard-section-heading, .dashboard-section-title { align-items: flex-start; flex-direction: column; gap: 5px; }
      .performance-dashboard .coverage-label { align-items: flex-start; flex-direction: column; gap: 3px; }
      .topic-performance-meta { align-items: flex-start; flex-direction: column; gap: 3px; }
      .question-nav.floating-ready { inset-inline: 8px; top: auto; bottom: calc(7px + env(safe-area-inset-bottom)); }
      .question-nav.floating-ready.is-open .question-palette { grid-template-columns: repeat(6, minmax(32px, 1fr)); }
      .question-nav.floating-ready.is-open .palette-key { grid-template-columns: 1fr 1fr; }
      .session-page { width: min(100% - 16px, 1180px); }
      .question-card { padding: 18px 14px; }
      .option { padding: 12px 10px; }
      .option-text { font-size: 14px; line-height: 1.5; }
      .question-actions > button, .submit-panel button, .resit-panel button { width: 100%; }
      .question-card.mobile-navigation-target { box-shadow: 0 0 0 3px rgba(23, 118, 109, .3), 0 16px 36px rgba(23, 44, 42, .12); }
      .flag-question, .copy-question, .copy-explanation { width: 100%; margin-inline: 0; }
      .explanation-copy-row { width: 100%; }
      .builder-step h2 { font-size: 20px; }
      .progress-card-wide:not(.performance-dashboard), .builder-panel, .result-summary, .explanation-panel { padding: 16px; }
      .review-queue-row, .continue-card { align-items: flex-start; flex-direction: column; }
      #original-book-app .book-page { padding-bottom: 3rem; }
      #study-topic-app .book-page { padding-bottom: 3rem; }
      #study-topic-app .topic-timed-row { grid-template-columns: 1fr; }
      #study-topic-app .topic-mode-button { align-items: flex-start; flex-direction: column; gap: .2rem; }
      #study-topic-app .topic-mode-button span { text-align: left; }
    }

    #study-topic-app .topic-mode-choice-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .55rem; }
    #study-topic-app .topic-mode-choice { position: relative; display: grid; gap: .22rem; min-height: 78px; padding: .8rem .85rem; border: 1px solid #c8d4d1; border-radius: 12px; background: #fafcfb; cursor: pointer; }
    #study-topic-app .topic-mode-choice input { position: absolute; top: .72rem; right: .72rem; accent-color: #176f63; }
    #study-topic-app .topic-mode-choice strong { padding-right: 1.25rem; color: #173f3b; font-size: .88rem; }
    #study-topic-app .topic-mode-choice span { color: #647570; font-size: .72rem; line-height: 1.35; }
    #study-topic-app .topic-mode-choice:has(input:checked) { border-color: #17766d; background: #f0f9f7; box-shadow: inset 0 0 0 1px #17766d; }
    #study-topic-app .topic-start-actions { display: grid; gap: .65rem; }
    #study-topic-app .topic-timer-select[hidden] { display: none !important; }
    #study-topic-app .topic-start-button { width: 100%; min-height: 44px; }
    .study-resume-options { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .85rem 1rem; border: 1px solid #b9d7cf; border-radius: 14px; background: #f0f8f6; }
    .study-resume-options[hidden] { display: none !important; }
    .study-resume-options > div { min-width: 0; }
    .study-resume-options small, .study-resume-options strong, .study-resume-options span { display: block; }
    .study-resume-options small { color: #247267; font-size: .65rem; font-weight: 850; letter-spacing: .07em; text-transform: uppercase; }
    .study-resume-options strong { margin-top: .15rem; color: #173e39; font-size: .9rem; }
    .study-resume-options span { margin-top: .12rem; color: #5d706d; font-size: .74rem; }
    .study-resume-options > button { flex: 0 0 auto; }

    @media (max-width: 680px) {
      #study-topic-app .topic-mode-choice-grid { grid-template-columns: 1fr; }
      .study-resume-options { align-items: stretch; flex-direction: column; }
      .study-resume-options > button { width: 100%; }
    }

    .autosave-indicator { display: inline-flex; align-items: center; gap: .4rem; min-height: 30px; padding: .35rem .65rem; border: 1px solid #bdd8d1; border-radius: 999px; color: #21645d; background: #eef8f5; font-size: .75rem; font-weight: 800; white-space: nowrap; }
    .autosave-indicator span { display: grid; width: 17px; height: 17px; place-items: center; border-radius: 50%; color: #fff; background: #2e7d72; font-size: .66rem; }
    .autosave-resume-card { display: flex; align-items: center; justify-content: space-between; gap: 1.25rem; margin: 0 0 1.25rem; padding: 1rem 1.15rem; border: 1px solid #b9d7cf; border-radius: 18px; background: linear-gradient(135deg, #eff9f6, #f9fcfb); box-shadow: 0 10px 28px rgba(22, 74, 67, .08); }
    .autosave-resume-copy { min-width: 0; }
    .autosave-resume-copy small, .autosave-resume-copy strong, .autosave-resume-copy span { display: block; }
    .autosave-resume-copy small { color: #247267; font-size: .69rem; font-weight: 850; letter-spacing: .08em; text-transform: uppercase; }
    .autosave-resume-copy strong { margin-top: .2rem; color: #173e39; }
    .autosave-resume-copy span { margin-top: .18rem; color: #5d706d; font-size: .78rem; }
    .autosave-resume-actions { display: flex; flex: 0 0 auto; gap: .55rem; }
    .autosave-restored-note { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin: 0 0 1rem; padding: .8rem 1rem; border: 1px solid #c5dcd7; border-radius: 14px; color: #315f59; background: #f3faf8; font-size: .8rem; }
    .autosave-restored-note strong { color: #174f48; }
    #autosaved-session-app .session-heading { align-items: flex-end; }
    #autosaved-session-app .question-kicker { flex-wrap: wrap; }

    @media (max-width: 680px) {
      .autosave-resume-card, .autosave-restored-note { align-items: stretch; flex-direction: column; }
      .autosave-resume-actions { display: grid; grid-template-columns: 1fr; width: 100%; }
      .autosave-resume-actions button { width: 100%; }
      .autosave-indicator { align-self: flex-start; }
    }

    .footer-verse { font-style: italic; line-height: 1.6; }
    .question-view-control { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 10px 0; padding: 4px; border-radius: 12px; background: #eef3f1; }
    .question-view-control button { min-height: 36px; border: 0; border-radius: 9px; padding: 7px 9px; background: transparent; color: #5f706b; font-size: 11px; font-weight: 850; cursor: pointer; }
    .question-view-control button.active { background: #fff; color: #173f3b; box-shadow: 0 2px 8px rgba(20, 50, 45, .1); }
    .question-step-controls { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 7px; margin: 9px 0 0; }
    .question-step-controls button { min-height: 38px; border: 1px solid #cbd8d5; border-radius: 10px; padding: 7px 9px; background: #fff; color: #234b46; font-size: 11px; font-weight: 850; cursor: pointer; }
    .question-step-controls button:last-child { justify-self: stretch; }
    .question-step-controls button:disabled { opacity: .42; cursor: not-allowed; }
    .question-step-controls span { min-width: 62px; color: #647570; font-size: 10px; font-weight: 800; text-align: center; white-space: nowrap; }
    .session-page.one-by-one-view .question-list { display: block; }
    .session-page.one-by-one-view .question-card[hidden] { display: none !important; }
    .session-page.fresh-session-scroll-stabilizing, .session-page.fresh-session-scroll-stabilizing .question-list { overflow-anchor: none; }
    .question-palette button.current-view { outline: 2px solid #176f63; outline-offset: 1px; box-shadow: inset 0 0 0 1px rgba(23, 111, 99, .18); }

    /* v11.3: compact copy controls, source-heading typography, and strict mobile one-by-one stepping */
    .copy-question,
    .copy-explanation {
      width: auto !important;
      min-width: 0 !important;
      min-height: 0 !important;
      margin-inline: 0;
      border: 0 !important;
      border-radius: 0 !important;
      padding: 1px 0 !important;
      background: transparent !important;
      color: var(--teal-dark, #0d5149);
      font-family: Arial, Helvetica, sans-serif;
      font-size: 9px !important;
      font-weight: 700;
      line-height: 1.35;
      letter-spacing: 0;
      text-transform: none;
      box-shadow: none !important;
      cursor: pointer;
    }
    .copy-question:hover,
    .copy-explanation:hover {
      border: 0 !important;
      background: transparent !important;
      color: var(--teal, #176f63);
      text-decoration: underline;
      text-underline-offset: 2px;
    }
    .copy-question[data-copy-state="success"],
    .copy-explanation[data-copy-state="success"] {
      border: 0 !important;
      background: transparent !important;
      color: var(--green, #26734f);
    }
    .copy-question[data-copy-state="error"],
    .copy-explanation[data-copy-state="error"] {
      border: 0 !important;
      background: transparent !important;
      color: var(--red, #a94238);
    }
    .explanation-copy-row {
      width: auto !important;
      margin: .35rem 0 .7rem;
    }

    /* Match both source-heading lines to the existing AI caveat (11px). */
    .explanation-heading .eyebrow,
    .explanation-heading h3,
    #original-book-app .book-explanation > .eyebrow,
    #original-book-app .book-explanation > h3,
    #autosaved-session-app .book-explanation > .eyebrow,
    #autosaved-session-app .book-explanation > h3 {
      font-size: 11px !important;
      line-height: 1.45;
    }
    .explanation-heading h3,
    #original-book-app .book-explanation > h3,
    #autosaved-session-app .book-explanation > h3 {
      margin: 1px 0 .3rem;
      font-family: Arial, Helvetica, sans-serif;
      font-weight: 800;
      letter-spacing: 0;
    }

    @media (max-width: 780px) {
      .question-nav.floating-ready:not(.is-open) .question-view-control { display: none; }
      .question-nav.floating-ready .question-step-controls { margin-top: 8px; }
      .question-nav.floating-ready .question-step-controls button { min-height: 40px; }
      .session-page:not(.one-by-one-view) .question-step-controls { display: none !important; }
      .session-page.one-by-one-view .question-step-controls { display: grid !important; }
    }
  `;
  document.head.appendChild(style);

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function naturalCompare(a, b) {
    return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
  }

  function prettyTopic(topic) {
    if (topicLabels[topic]) return topicLabels[topic];
    return String(topic || "")
      .toLowerCase()
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  const topics = [...new Set(questions.map((question) => question.category))]
    .sort((a, b) => naturalCompare(prettyTopic(a), prettyTopic(b)));

  function setsForTopic(topic) {
    const counts = new Map();
    questions.forEach((question) => {
      if (question.category !== topic) return;
      counts.set(Number(question.set), (counts.get(Number(question.set)) || 0) + 1);
    });
    return [...counts.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([set, count]) => ({ set, count }));
  }

  function parsedOptions(question) {
    return (question.reviewed_options || question.options || []).map((raw, index) => {
      const match = String(raw).match(/^\s*([A-Z])[.)]\s*(.*)$/s);
      return {
        letter: match ? match[1] : String.fromCharCode(65 + index),
        text: match ? match[2] : String(raw),
      };
    });
  }

  function originalAnswers(question) {
    const sourceAnswer = question.answer_review && question.answer_review.original_book_answer;
    if (sourceAnswer) return String(sourceAnswer).split(/\s*(?:,|\/|\bor\b)\s*/i).filter(Boolean);
    if (Array.isArray(question.reviewed_answer_candidates) && question.reviewed_answer_candidates.length) {
      return question.reviewed_answer_candidates;
    }
    return [question.reviewed_answer || question.answer].filter(Boolean);
  }

  function isOriginalCorrect(question, answer) {
    return Boolean(answer && originalAnswers(question).includes(answer));
  }

  function sourcePageLabel(source) {
    const pages = source.answer_printed_pages || [];
    if (!pages.length) return "answer page not recorded";
    return pages.length > 1 ? `answer pp. ${pages[0]}–${pages[pages.length - 1]}` : `answer p. ${pages[0]}`;
  }

  function cleanParagraphs(text) {
    return String(text || "")
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.replace(/\s*\n\s*/g, " ").trim())
      .filter(Boolean);
  }

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Local file access can block the modern Clipboard API; use the legacy fallback below.
      }
    }
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.setAttribute("aria-hidden", "true");
    textarea.style.position = "fixed";
    textarea.style.inset = "0 auto auto -9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    textarea.remove();
    return copied;
  }

  async function copyWithFeedback(button, text) {
    const defaultLabel = button.dataset.defaultLabel || button.textContent;
    button.dataset.defaultLabel = defaultLabel;
    const copied = await copyText(text);
    button.dataset.copyState = copied ? "success" : "error";
    button.textContent = copied ? "[Copied ✓]" : "[Copy failed]";
    window.setTimeout(() => {
      if (!button.isConnected) return;
      button.textContent = defaultLabel;
      delete button.dataset.copyState;
    }, 1800);
  }

  function structuredVisualText(question) {
    const html = question.visual_content && question.visual_content.responsive_html;
    if (!html) return "";
    const container = document.createElement("div");
    container.innerHTML = html;
    return String(container.textContent || "").replace(/\s+/g, " ").trim();
  }

  function questionCopyText(question) {
    const source = question.original_source || {};
    const lines = [
      "Final FRCA SBA Question Bank",
      `Question ID ${question.id}`,
      `Source: ${source.book_title || source.book_short_title || "Not recorded"} · ${source.source_group || "source group not recorded"} · Question ${source.source_question_number || "not recorded"} · p. ${source.question_printed_page || source.question_pdf_page || "not recorded"}`,
      "",
      question.question,
      "",
      ...parsedOptions(question).map((option) => `${option.letter}. ${option.text}`),
    ];
    const visualText = structuredVisualText(question);
    if (visualText) lines.push("", "Clinical data:", visualText);
    const imageUrl = question.visual_content && question.visual_content.image_url;
    if (imageUrl) lines.push("", `Question image: ${imageUrl}`);
    return lines.join("\n");
  }

  function explanationCopyText(question) {
    const source = question.original_source || {};
    const answer = originalAnswers(question).join(" or ") || "Not recorded";
    const lines = [
      "Final FRCA SBA Question Bank",
      `Explanation for Question ID ${question.id}`,
      `Source: ${source.book_title || source.book_short_title || "Not recorded"} · ${source.source_group || "source group not recorded"} · Question ${source.source_question_number || "not recorded"} · ${sourcePageLabel(source)}`,
      `Original book answer: ${answer}`,
      "",
      cleanParagraphs(source.original_answer_explanation).join("\n\n"),
    ];
    const urls = source.explanation_image_urls || [];
    if (urls.length) lines.push("", "Explanation images:", ...urls);
    return lines.join("\n").trim();
  }

  function enhanceCopyButtons(root) {
    // Copy controls were intentionally removed in v11.4. Keep this cleanup
    // hook so a stale DOM restored by the browser cannot retain older buttons.
    root.querySelectorAll("[data-copy-question], [data-copy-explanation], .copy-question, .copy-explanation").forEach((button) => button.remove());
    root.querySelectorAll(".explanation-copy-row").forEach((row) => {
      if (!row.children.length) row.remove();
    });
  }

  const footerVerses = [
    "“And if all the trees on earth were pens and the ocean [were ink], replenished hereafter by seven more oceans, the words of Allah would not be exhausted. Indeed, Allah is Exalted in Might and Wise.” (Al-Quran 31:27)",
    "\"Say, 'Are those who know equal to those who do not know?' Only those with understanding will take heed.\" (Al-Quran 39:9)",
    "\"[God] who created death and life to test you [as to] which of you is best in deed—and He is the Exalted in Might, the Forgiving.\" (Al-Quran 67:2)",
    "\"And I did not create the jinn and mankind except to worship Me [and know Me].\" (Al-Quran 51:56)",
    "\"Verily We created man from a product of wet earth; then placed him as a drop in a safe lodging; then We fashioned the drop into a clot... then formed the bones and clothed them with flesh; then produced it another creation. So blessed be Allah, the Best of Creators!\" (Surah Al-Quran 23:12-14)",
    "\"And of His signs is that He created you from dust; then—behold!—you are human beings dispersing [across the earth].\" (Al-Quran 30:20)",
    "\"Indeed, We created humankind in the best of form/stature.\" (Al-Quran 95:4)",
    "\"And Allah has extracted you from the wombs of your mothers not knowing a thing, and He made for you hearing and vision and intellect that perhaps you would be grateful.\" (Al-Quran 16:78)",
    "“Indeed, in the creation of the heavens and the earth, and the alternation of the night and the day, there are signs for people of understanding.” (Al-Quran 3:190)",
    "“It is He Who has created you from dust then from a sperm-drop, then from a leech-like clot; then does he get you out [into the light] as a child: then lets you [grow and] reach your age of full strength; then lets you become old,- though of you there are some who die before;- and lets you reach a term appointed; in order that you may learn wisdom.” (Al-Quran 40:67)",
    "“Does not man see that it is We Who created him from a sperm-drop? Yet behold! He [stands forth] as an open disputer!” (Al-Quran 36:77)",
    "“…Even as We produced the first creation, so shall We produce a new one; a promise We have undertaken. Truly shall We fulfil it.” (Al-Quran 21:104)"
  ];
  let footerVerseIndex = 0;

  function applyFooterVerse(root = document) {
    root.querySelectorAll(".site-footer .footer-inner").forEach((footer) => {
      let verse = footer.querySelector(":scope > p.footer-verse");
      if (!verse) verse = [...footer.querySelectorAll(":scope > p")].find((paragraph) => !paragraph.classList.contains("source-acknowledgement"));
      if (!verse) {
        verse = document.createElement("p");
        footer.appendChild(verse);
      }
      verse.classList.add("footer-verse");
      verse.textContent = footerVerses[footerVerseIndex];
    });
  }

  function rotateFooterVerse() {
    footerVerseIndex = (footerVerseIndex + 1) % footerVerses.length;
    applyFooterVerse(document);
  }

  function enhanceSourceAcknowledgement(root) {
    applyFooterVerse(root);
    root.querySelectorAll(".site-footer .footer-inner").forEach((footer) => {
      if (footer.querySelector(".source-acknowledgement")) return;
      const acknowledgement = document.createElement("p");
      acknowledgement.className = "source-acknowledgement";
      acknowledgement.textContent = "Source acknowledgement: Questions and original answer explanations are attributed to their supplied source books on each question. Copyright remains with the respective authors and publishers; this question bank is intended for personal educational study.";
      footer.appendChild(acknowledgement);
    });
  }

  function formatClock(milliseconds) {
    const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours) return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  function encodePart(value) {
    return encodeURIComponent(String(value));
  }

  function hashParts() {
    return location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map((part) => decodeURIComponent(part));
  }

  function setHash(parts) {
    saveCurrentSessionDraft("navigation");
    location.hash = `#/${parts.map(encodePart).join("/")}`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function groupBooks() {
    const byBook = new Map();
    for (const question of questions) {
      const source = question.original_source || {};
      const title = source.book_title || source.book_short_title || "Source not recorded";
      if (!byBook.has(title)) {
        byBook.set(title, {
          title,
          shortTitle: source.book_short_title || title,
          sourceFile: source.source_file || "",
          questions: [],
          firstPage: Number(source.question_pdf_page) || Number.MAX_SAFE_INTEGER,
        });
      }
      const book = byBook.get(title);
      book.questions.push(question);
      book.firstPage = Math.min(book.firstPage, Number(source.question_pdf_page) || Number.MAX_SAFE_INTEGER);
    }

    const books = [...byBook.values()];
    books.sort((a, b) => {
      const ai = preferredBookFiles.indexOf(a.sourceFile);
      const bi = preferredBookFiles.indexOf(b.sourceFile);
      if (ai >= 0 || bi >= 0) return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
      return naturalCompare(a.title, b.title);
    });

    for (const book of books) {
      const groups = new Map();
      for (const question of book.questions) {
        const source = question.original_source || {};
        const groupName = source.source_group || "Source group not recorded";
        if (!groups.has(groupName)) groups.set(groupName, { name: groupName, questions: [], firstPage: Number.MAX_SAFE_INTEGER });
        const group = groups.get(groupName);
        group.questions.push(question);
        group.firstPage = Math.min(group.firstPage, Number(source.question_pdf_page) || Number.MAX_SAFE_INTEGER);
      }
      book.groups = [...groups.values()].sort((a, b) => a.firstPage - b.firstPage || naturalCompare(a.name, b.name));
      for (const group of book.groups) {
        group.questions.sort((a, b) => {
          const an = Number.parseFloat(a.original_source && a.original_source.source_question_number);
          const bn = Number.parseFloat(b.original_source && b.original_source.source_question_number);
          if (Number.isFinite(an) && Number.isFinite(bn) && an !== bn) return an - bn;
          return (Number(a.original_source && a.original_source.question_pdf_page) || 0) - (Number(b.original_source && b.original_source.question_pdf_page) || 0) || Number(a.id) - Number(b.id);
        });
      }
    }
    return books;
  }

  const books = groupBooks();

  function enhanceExplanationImages(root) {
    root.querySelectorAll(".explanation-panel").forEach((panel) => {
      if (panel.dataset.imagesEnhanced === "true") return;
      const id = Number((panel.getAttribute("aria-label") || "").match(/(\d+)$/)?.[1]);
      const question = questionById.get(id);
      const urls = question && question.original_source && question.original_source.explanation_image_urls;
      if (!Array.isArray(urls) || !urls.length) return;
      panel.dataset.imagesEnhanced = "true";
      panel.querySelectorAll(".figure-hosting-note").forEach((note) => note.remove());
      const container = document.createElement("div");
      container.className = "explanation-image-grid";
      urls.forEach((url, index) => {
        const image = document.createElement("img");
        image.src = url;
        image.alt = urls.length > 1 ? `Explanation figure ${index + 1}` : "Explanation figure";
        image.loading = "lazy";
        image.decoding = "async";
        container.appendChild(image);
      });
      const sourceCard = panel.querySelector(".original-source-card") || panel;
      sourceCard.appendChild(container);
    });
  }

  function addOriginalBookCard(root) {
    const grid = root.querySelector(".mode-grid");
    if (!grid || grid.querySelector("#original-books-card")) return;
    const card = document.createElement("article");
    card.id = "original-books-card";
    card.className = "mode-card original-book-tone";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", "Open Original Book Question Set");
    card.innerHTML = `
      <div class="mode-number">04</div>
      <h3>Original Book Question Set</h3>
      <p>Practise questions in the original book, paper and question order reconstructed from the source metadata.</p>
      <div class="mode-meta">5 books · ${books.reduce((sum, book) => sum + book.groups.length, 0)} original sets</div>
      <button class="card-link" type="button">Open Original Book Question Set <span aria-hidden="true">→</span></button>
    `;
    card.addEventListener("click", () => setHash(["books"]));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setHash(["books"]);
      }
    });
    grid.appendChild(card);
  }

  function combineStudyByTopicCards(root) {
    const grid = root.querySelector(".mode-grid");
    if (!grid) return;
    const legacyCards = [...grid.querySelectorAll(".mode-card")].filter((card) => {
      const heading = card.querySelector("h3")?.textContent.trim();
      return heading === "Revision Mode" || heading === "Exam Mode" || heading === "Test Yourself";
    });
    legacyCards.forEach((card) => card.remove());

    let card = grid.querySelector("#study-topic-card");
    if (!card) {
      card = document.createElement("article");
      card.id = "study-topic-card";
      card.className = "mode-card teal";
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", "Open Study by Topic");
      card.innerHTML = `
        <div class="mode-number">01</div>
        <h3>Study by Topic</h3>
        <p>Choose a topic and set, then practise in Study, Test Yourself or Timed mode.</p>
        <div class="mode-meta">${topics.length} topics · Three session options</div>
        <button class="card-link" type="button">Open Study by Topic <span aria-hidden="true">→</span></button>
      `;
      const activate = () => setHash(["study-topic"]);
      card.addEventListener("click", (event) => {
        if (event.target.closest("a, input, select, label")) return;
        activate();
      });
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          activate();
        }
      });
      grid.prepend(card);
    }

    const orderedCards = [...grid.querySelectorAll(".mode-card")];
    orderedCards.forEach((item, index) => {
      const number = item.querySelector(".mode-number");
      const label = String(index + 1).padStart(2, "0");
      if (number && number.textContent !== label) number.textContent = label;
    });
  }

  function combineMainNavigation(root) {
    const nav = root.querySelector(".main-nav");
    if (!nav) return;
    [...nav.querySelectorAll("button")].forEach((button) => {
      const label = button.textContent.trim();
      if (label === "Revision" || label === "Exam" || label === "Test Yourself") button.remove();
    });

    const findButton = (labels) => [...nav.querySelectorAll("button")].find((button) => labels.includes(button.textContent.trim()));
    const ensureButton = (labels, text, route) => {
      let button = findButton(labels);
      if (!button) {
        button = document.createElement("button");
        button.type = "button";
        button.textContent = text;
        nav.appendChild(button);
      }
      if (!button.dataset.v116GlobalNav) {
        button.dataset.v116GlobalNav = route;
        button.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopImmediatePropagation();
          setHash([route]);
        }, true);
      }
      return button;
    };

    const study = ensureButton(["Study by Topic", "Study"], "Study by Topic", "study-topic");
    const mock = ensureButton(["Mock exam", "Mock Exam", "Mock"], "Mock exam", "mock");
    const books = ensureButton(["Original books", "Original Books", "Original Book Question Set"], "Original books", "books");
    const discussions = ensureButton(["Discussions", "Discussion"], "Discussions", "discussions");
    const desired = [study, mock, books, discussions];
    const current = [...nav.querySelectorAll(":scope > button")];
    // Reorder only when the DOM is genuinely different. Re-appending the same
    // nodes on every enhancement pass creates a MutationObserver feedback loop.
    if (current.length !== desired.length || desired.some((button, index) => current[index] !== button)) {
      const fragment = document.createDocumentFragment();
      desired.forEach((button) => fragment.appendChild(button));
      nav.replaceChildren(fragment);
    }
  }

  function makeModeCardsClickable(root) {
    root.querySelectorAll(".mode-card").forEach((card) => {
      if (card.id === "original-books-card" || card.id === "study-topic-card" || card.dataset.wholeCard === "true") return;
      card.dataset.wholeCard = "true";
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      const activate = () => card.querySelector(".card-link")?.click();
      card.addEventListener("click", (event) => {
        if (event.target.closest("button, a, input, select, label")) return;
        activate();
      });
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          activate();
        }
      });
    });
  }

  function renameExamMode(root) {
    const exact = new Map([
      ["Exam", "Test Yourself"],
      ["Exam Mode", "Test Yourself"],
      ["Open Exam Mode →", "Open Test Yourself →"],
      ["Latest exam", "Latest test"],
      ["Average exam", "Average test"],
      ["Best exam", "Best test"],
      ["Start exam", "Start test"],
      ["Re-sit exam", "Re-sit test"],
      ["Exam submitted", "Test submitted"],
    ]);
    const selectors = [
      ".main-nav button", ".mode-card h3", ".mode-card .card-link", ".breadcrumbs button", ".breadcrumbs span",
      ".page-heading .eyebrow", ".session-heading .eyebrow", ".performance-grid span", ".set-card-actions button",
      ".result-copy h2",
    ];
    root.querySelectorAll(selectors.join(",")).forEach((element) => {
      const value = element.textContent.trim();
      if (exact.has(value)) element.textContent = exact.get(value);
      else if (/^Exam Mode\b/.test(value)) element.textContent = value.replace(/^Exam Mode\b/, "Test Yourself");
    });
    root.querySelectorAll(".mode-coverage > span").forEach((element) => {
      const first = element.firstChild;
      if (first && /^Exam\s/.test(first.nodeValue || "")) first.nodeValue = (first.nodeValue || "").replace(/^Exam/, "Test Yourself");
    });
    root.querySelectorAll(".hero-text").forEach((element) => {
      element.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) node.nodeValue = (node.nodeValue || "").replace("timed-style topic exams", "timed-style topic tests");
      });
    });
  }

  function refineHomePage(root) {
    document.title = "Final FRCA SBA Question Bank";
    const heroCopy = root.querySelector(".hero-copy");
    if (heroCopy) {
      const title = heroCopy.querySelector("h1");
      if (title && title.textContent !== "Final FRCA SBA Question Bank") title.textContent = "Final FRCA SBA Question Bank";
      [...heroCopy.children].forEach((element) => {
        if (element.matches("p.eyebrow") && element.textContent.trim() === "Final FRCA question workspace") element.remove();
      });
    }
    root.querySelectorAll(".attention-block").forEach((section) => section.remove());
    root.querySelectorAll(".mode-card").forEach((card) => {
      const label = card.querySelector("h3")?.textContent.trim();
      if (label === "Mock Exam") { card.classList.remove("coral"); card.classList.add("blue"); }
      if (label === "Original Book Question Set") { card.classList.remove("violet", "coral", "blue", "teal"); card.classList.add("original-book-tone"); }
    });
    // The legacy "Return to last set" card duplicates the newer autosaved
    // session workflow. Keep only the Autosaved Session card on the homepage.
    root.querySelectorAll(".continue-card").forEach((card) => card.remove());
  }

  function enhanceAboutNotice(root) {
    const progressSection = root.querySelector(".progress-section");
    if (!progressSection) return;
    let notice = root.querySelector(".about-question-bank") || root.querySelector(".notice.page-width");
    if (!notice) {
      notice = document.createElement("aside");
      progressSection.insertAdjacentElement("afterend", notice);
    }
    notice.className = "about-question-bank page-width";
    notice.setAttribute("aria-labelledby", "about-question-bank-heading");
    if (notice.dataset.aboutEnhanced === "true") return;
    notice.dataset.aboutEnhanced = "true";
    notice.innerHTML = `
      <div><p class="eyebrow">About</p><h2 id="about-question-bank-heading">About this question bank</h2></div>
      <p>Questions and explanations are aligned to the cited original books. Some explanations may reflect historical practice or the guidance available when those books were published; check current clinical guidance and local policy before applying them in clinical care.</p>
    `;
  }

  function enhanceFreshResitButtons(root) {
    root.querySelectorAll(".resit-panel button").forEach((button) => {
      if (button.dataset.freshResit === "true") return;
      button.dataset.freshResit = "true";
      button.addEventListener("click", (event) => {
        const parts = hashParts();
        if (parts[0] !== "exam" || !parts[1] || !parts[2]) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        clearSessionAutosave();
        setHash(["exam", parts[1], parts[2], `resit-${Date.now().toString(36)}`]);
      }, true);
    });
  }

  function readProgressData() {
    try {
      const parsed = JSON.parse(localStorage.getItem(progressStorageKey) || "null");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function readOriginalBookProgress() {
    try {
      const parsed = JSON.parse(localStorage.getItem(originalBookProgressStorageKey) || "null");
      return parsed && typeof parsed === "object"
        ? { questionStats: parsed.questionStats || {}, history: Array.isArray(parsed.history) ? parsed.history : [] }
        : { questionStats: {}, history: [] };
    } catch {
      return { questionStats: {}, history: [] };
    }
  }

  function originalBookSummary(progress = readOriginalBookProgress()) {
    const records = Object.entries(progress.questionStats || {});
    return {
      attempts: records.reduce((sum, [, record]) => sum + (Number(record.attempts) || 0), 0),
      correct: records.reduce((sum, [, record]) => sum + (Number(record.correct) || 0), 0),
      unanswered: records.reduce((sum, [, record]) => sum + (Number(record.unanswered) || 0), 0),
      attemptedIds: records
        .filter(([, record]) => (Number(record.correct) || 0) + (Number(record.incorrect) || 0) > 0)
        .map(([id]) => Number(id)),
      completedSets: progress.history.length,
    };
  }

  let originalBookProgressDirty = false;

  function recordOriginalBookOutcomes(items, completedSession) {
    if (!items.length) return;
    const core = readProgressData();
    const coreQuestionStats = { ...(core.questionStats || {}) };
    const bookProgress = readOriginalBookProgress();
    const bookQuestionStats = { ...bookProgress.questionStats };

    items.forEach(({ question, outcome }) => {
      const id = String(question.id);
      const updateRecord = (record, includeMode) => {
        const previous = record || { attempts: 0, correct: 0, incorrect: 0, unanswered: 0, needsReview: false, topic: question.category };
        const next = {
          ...previous,
          attempts: (Number(previous.attempts) || 0) + 1,
          correct: (Number(previous.correct) || 0) + (outcome === "correct" ? 1 : 0),
          incorrect: (Number(previous.incorrect) || 0) + (outcome === "incorrect" ? 1 : 0),
          unanswered: (Number(previous.unanswered) || 0) + (outcome === "unanswered" ? 1 : 0),
          needsReview: outcome !== "correct",
          lastOutcome: outcome,
          topic: question.category,
        };
        if (includeMode) {
          const modeKey = completedSession ? "originalBookAssessment" : "originalBookStudy";
          const mode = previous.byMode?.[modeKey] || { attempts: 0, correct: 0, answered: 0 };
          next.byMode = {
            ...(previous.byMode || {}),
            [modeKey]: {
              attempts: (Number(mode.attempts) || 0) + 1,
              correct: (Number(mode.correct) || 0) + (outcome === "correct" ? 1 : 0),
              answered: (Number(mode.answered) || 0) + (outcome === "unanswered" ? 0 : 1),
            },
          };
        }
        return next;
      };
      coreQuestionStats[id] = updateRecord(coreQuestionStats[id], true);
      bookQuestionStats[id] = updateRecord(bookQuestionStats[id], false);
    });

    core.questionStats = coreQuestionStats;
    localStorage.setItem(progressStorageKey, JSON.stringify(core));
    const history = [...bookProgress.history];
    if (completedSession) history.push(completedSession);
    localStorage.setItem(originalBookProgressStorageKey, JSON.stringify({ questionStats: bookQuestionStats, history }));
    originalBookProgressDirty = true;
  }

  function rebuildCoreModeStats(questionStats) {
    const modes = { revision: { attempts: 0, correct: 0, attemptedIds: [] }, exam: { attempts: 0, correct: 0, attemptedIds: [] }, mock: { attempts: 0, correct: 0, attemptedIds: [] } };
    Object.entries(questionStats || {}).forEach(([id, record]) => {
      Object.keys(modes).forEach((mode) => {
        const value = record.byMode?.[mode];
        if (!value) return;
        modes[mode].attempts += Number(value.attempts) || 0;
        modes[mode].correct += Number(value.correct) || 0;
        if ((Number(value.answered) || 0) > 0) modes[mode].attemptedIds.push(Number(id));
      });
    });
    return modes;
  }

  function resetTopicIncludingOriginalBooks(topic) {
    const ids = new Set(questions.filter((question) => question.category === topic).map((question) => Number(question.id)));
    const core = readProgressData();
    const revision = { ...(core.revision || {}) };
    const exam = { ...(core.exam || {}) };
    const questionStats = { ...(core.questionStats || {}) };
    delete revision[topic];
    delete exam[topic];
    ids.forEach((id) => delete questionStats[String(id)]);
    const flaggedIds = (core.flaggedIds || []).filter((id) => !ids.has(Number(id)));
    const mock = { ...(core.mock || {}), seenIds: (core.mock?.seenIds || []).filter((id) => !ids.has(Number(id))) };
    const nextCore = {
      ...core,
      revision,
      exam,
      mock,
      questionStats,
      modeStats: rebuildCoreModeStats(questionStats),
      examHistory: (core.examHistory || []).filter((attempt) => attempt.topic !== topic),
      flaggedIds,
      lastSession: core.lastSession?.topic === topic ? null : core.lastSession,
    };
    localStorage.setItem(progressStorageKey, JSON.stringify(nextCore));

    const book = readOriginalBookProgress();
    const bookQuestionStats = { ...book.questionStats };
    ids.forEach((id) => delete bookQuestionStats[String(id)]);
    const history = book.history.filter((attempt) => attempt.topic !== topic && !(attempt.topics || []).includes(topic));
    localStorage.setItem(originalBookProgressStorageKey, JSON.stringify({ questionStats: bookQuestionStats, history }));
    deleteStudySessionsForTopic(topic);
    const draft = readSessionAutosave();
    if (draft && (draft.route?.[1] === topic || (draft.questionIds || []).some((id) => questionById.get(Number(id))?.category === topic))) clearSessionAutosave();
  }

  function enhanceResetControls(root) {
    const overall = root.querySelector(".progress-reset");
    if (overall && overall.dataset.allModesReset !== "true") {
      overall.dataset.allModesReset = "true";
      overall.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!window.confirm("Reset all Study by Topic, Test Yourself, Mock Exam and Original Book progress on this device?")) return;
        localStorage.removeItem(progressStorageKey);
        localStorage.removeItem(originalBookProgressStorageKey);
        localStorage.removeItem(sessionAutosaveStorageKey);
        localStorage.removeItem(studySessionsStorageKey);
        window.location.reload();
      }, true);
    }

    root.querySelectorAll(".topic-reset, .split-heading > .secondary-button").forEach((button) => {
      if (!/^Reset (?:topic|this topic)$/.test(button.textContent.trim()) || button.dataset.allModesTopicReset === "true") return;
      button.dataset.allModesTopicReset = "true";
      button.addEventListener("click", (event) => {
        let topic = hashParts()[1];
        const topicLabel = button.closest(".topic-card")?.querySelector(".topic-title")?.textContent.trim();
        if (topicLabel) topic = topics.find((candidate) => prettyTopic(candidate) === topicLabel);
        if (!topic) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!window.confirm(`Reset saved progress for ${prettyTopic(topic)} across every study mode?`)) return;
        resetTopicIncludingOriginalBooks(topic);
        window.location.reload();
      }, true);
    });
  }

  function percentageFromText(value) {
    const match = String(value || "").match(/(\d+(?:\.\d+)?)\s*%/);
    return match ? Number(match[1]) : null;
  }

  function performanceBand(value) {
    if (!Number.isFinite(value)) return "no-data";
    if (value >= 70) return "strong";
    if (value >= 50) return "developing";
    return "focus";
  }

  function assessmentHistoryData(progress = readProgressData(), bookProgress = readOriginalBookProgress()) {
    const rows = [];
    let order = 0;
    (Array.isArray(progress.examHistory) ? progress.examHistory : []).forEach((attempt) => {
      const score = Number(attempt?.score);
      if (!Number.isFinite(score)) return;
      rows.push({ score, submittedAt: attempt.submittedAt || "", kind: "Topic assessment", topic: attempt.topic || "", order: order++ });
    });
    (Array.isArray(progress.mockHistory) ? progress.mockHistory : []).forEach((attempt) => {
      const score = Number(attempt?.score);
      if (!Number.isFinite(score)) return;
      rows.push({ score, submittedAt: attempt.submittedAt || "", kind: "Mock exam", topic: "", order: order++ });
    });
    (Array.isArray(bookProgress.history) ? bookProgress.history : []).forEach((attempt) => {
      if (attempt?.mode === "study") return;
      const score = Number(attempt?.score);
      if (!Number.isFinite(score)) return;
      rows.push({ score, submittedAt: attempt.submittedAt || "", kind: attempt.mode === "timed" ? "Original book timed" : "Original book test", topic: "", order: order++ });
    });
    return rows.sort((left, right) => {
      const lt = Date.parse(left.submittedAt) || 0;
      const rt = Date.parse(right.submittedAt) || 0;
      return lt - rt || left.order - right.order;
    });
  }

  function assessmentSummary(history) {
    const scores = history.map((item) => Number(item.score)).filter(Number.isFinite);
    const recent = scores.slice(-5);
    const latest = scores.length ? scores[scores.length - 1] : null;
    const recentAverage = recent.length ? Math.round(recent.reduce((sum, score) => sum + score, 0) / recent.length) : null;
    const allTimeAverage = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null;
    const best = scores.length ? Math.max(...scores) : null;
    let trend = { label: "Not enough data", symbol: "—", band: "neutral", delta: null };
    if (recent.length >= 2) {
      const delta = recent[recent.length - 1] - recent[0];
      if (delta >= 5) trend = { label: "Improving", symbol: "↑", band: "strong", delta };
      else if (delta <= -5) trend = { label: "Needs attention", symbol: "↓", band: "focus", delta };
      else trend = { label: "Stable", symbol: "→", band: "developing", delta };
    }
    return { scores, recent, latest, recentAverage, allTimeAverage, best, trend };
  }

  function questionAssessmentStats(record) {
    const modes = [record?.byMode?.exam, record?.byMode?.mock, record?.byMode?.originalBookAssessment];
    return modes.reduce((total, mode) => ({
      attempts: total.attempts + (Number(mode?.attempts) || 0),
      correct: total.correct + (Number(mode?.correct) || 0),
      answered: total.answered + (Number(mode?.answered) || 0),
    }), { attempts: 0, correct: 0, answered: 0 });
  }

  function topicReadinessData(progress = readProgressData()) {
    const totals = new Map();
    questions.forEach((question) => totals.set(question.category, (totals.get(question.category) || 0) + 1));
    const grouped = new Map([...totals.keys()].map((topic) => [topic, { topic, total: totals.get(topic), seen: 0, assessed: 0, correct: 0 }]));
    Object.entries(progress.questionStats || {}).forEach(([id, record]) => {
      const topic = record?.topic || questionById.get(Number(id))?.category;
      if (!topic || !grouped.has(topic)) return;
      const current = grouped.get(topic);
      const seen = (Number(record?.correct) || 0) + (Number(record?.incorrect) || 0) > 0;
      if (seen) current.seen += 1;
      const assessed = questionAssessmentStats(record);
      current.assessed += assessed.attempts;
      current.correct += assessed.correct;
    });
    return [...grouped.values()].map((record) => {
      const coverage = record.total ? Math.round((record.seen / record.total) * 100) : 0;
      const rawAccuracy = record.assessed ? Math.round((record.correct / record.assessed) * 100) : null;
      const sufficient = record.assessed >= 5;
      const accuracy = sufficient ? rawAccuracy : null;
      const band = !sufficient ? "neutral" : performanceBand(accuracy);
      const status = !sufficient ? "Insufficient data" : accuracy >= 70 ? "Strong" : accuracy >= 50 ? "Developing" : "Needs attention";
      const priority = band === "focus" ? 0 : band === "developing" ? 1 : band === "neutral" ? 2 : 3;
      return { ...record, coverage, rawAccuracy, accuracy, sufficient, band, status, priority };
    }).filter((record) => record.seen > 0 || record.assessed > 0)
      .sort((left, right) => left.priority - right.priority || (left.accuracy ?? 101) - (right.accuracy ?? 101) || left.coverage - right.coverage || naturalCompare(left.topic, right.topic))
      .slice(0, 6);
  }

  function learningActivityData(progress = readProgressData()) {
    const studyIds = new Set();
    let studyChecks = 0;
    let assessmentAnswers = 0;
    Object.entries(progress.questionStats || {}).forEach(([id, record]) => {
      const topicStudy = record?.byMode?.revision;
      const bookStudy = record?.byMode?.originalBookStudy;
      if ((Number(topicStudy?.answered) || 0) > 0 || (Number(bookStudy?.answered) || 0) > 0) studyIds.add(Number(id));
      studyChecks += (Number(topicStudy?.attempts) || 0) + (Number(bookStudy?.attempts) || 0);
      const assessed = questionAssessmentStats(record);
      assessmentAnswers += assessed.answered;
    });
    return { studiedQuestions: studyIds.size, studyChecks, assessmentAnswers };
  }

  function reviewQueueData(progress = readProgressData()) {
    const flagged = new Set((progress.flaggedIds || []).map(Number));
    const review = new Set(flagged);
    let incorrect = 0;
    let unanswered = 0;
    Object.entries(progress.questionStats || {}).forEach(([id, record]) => {
      if (!record?.needsReview) return;
      review.add(Number(id));
      if (record.lastOutcome === "incorrect") incorrect += 1;
      if (record.lastOutcome === "unanswered") unanswered += 1;
    });
    return { total: review.size, incorrect, unanswered, flagged: flagged.size };
  }

  function enhanceProgressDashboard(root) {
    const dashboard = root.querySelector(".progress-card-wide");
    if (!dashboard) return;
    dashboard.classList.add("performance-dashboard");
    dashboard.querySelectorAll(".attention-block").forEach((section) => section.remove());
    const progress = readProgressData();
    const bookProgress = readOriginalBookProgress();
    const bookSummary = originalBookSummary(bookProgress);
    const history = assessmentHistoryData(progress, bookProgress);
    const summary = assessmentSummary(history);
    const learning = learningActivityData(progress);
    const reviewData = reviewQueueData(progress);

    const heading = dashboard.querySelector(".progress-card-heading");
    const headingTitle = heading?.querySelector("h2");
    if (headingTitle && headingTitle.textContent !== "Your Final FRCA progress") headingTitle.textContent = "Your Final FRCA progress";
    const eyebrow = heading?.querySelector(".eyebrow");
    if (eyebrow) eyebrow.textContent = "Coverage · readiness · trajectory";

    let heroMetrics = heading?.querySelector(".performance-hero-metrics");
    if (heading && !heroMetrics) {
      heroMetrics = document.createElement("div");
      heroMetrics.className = "performance-hero-metrics";
      heading.appendChild(heroMetrics);
    }
    if (heroMetrics) {
      const signature = `${summary.recentAverage}:${history.length}`;
      if (heroMetrics.dataset.signature !== signature) {
        heroMetrics.dataset.signature = signature;
        heroMetrics.innerHTML = `
          <div class="performance-hero-metric"><strong>${summary.recentAverage === null ? "—" : `${summary.recentAverage}%`}</strong><span>Recent average</span></div>
          <div class="performance-hero-metric"><strong>${history.length}</strong><span>Assessments</span></div>
        `;
      }
    }

    const coverage = dashboard.querySelector(".coverage-block");
    if (coverage && !coverage.querySelector(".dashboard-section-heading")) {
      const coverageHeading = document.createElement("div");
      coverageHeading.className = "dashboard-section-heading";
      coverageHeading.innerHTML = `<div><span class="dashboard-icon" aria-hidden="true">↗</span><strong>Overall coverage</strong></div><small>How much of the bank you have encountered</small>`;
      coverage.prepend(coverageHeading);
    }
    if (coverage) {
      const attemptedIds = new Set([
        ...(progress.modeStats?.revision?.attemptedIds || []),
        ...(progress.modeStats?.exam?.attemptedIds || []),
        ...(progress.modeStats?.mock?.attemptedIds || []),
        ...Object.values(progress.revision || {}).flatMap((record) => record.attemptedIds || []),
        ...bookSummary.attemptedIds,
      ].map(Number));
      const percentage = questions.length ? Math.round((attemptedIds.size / questions.length) * 100) : 0;
      const count = coverage.querySelector(".coverage-label strong");
      const label = coverage.querySelector(".coverage-label span");
      const track = coverage.querySelector(".coverage-track");
      const fill = track?.querySelector("span");
      if (count) count.textContent = `${attemptedIds.size} / ${questions.length.toLocaleString()} questions`;
      if (label) label.textContent = `${percentage}% covered`;
      if (track) track.setAttribute("aria-valuenow", String(percentage));
      if (fill) fill.style.width = `${percentage}%`;
      const heroAttempted = [...root.querySelectorAll(".hero-stats > span")].find((item) => /attempted/i.test(item.textContent));
      const heroValue = heroAttempted?.querySelector("strong");
      if (heroValue) heroValue.textContent = String(attemptedIds.size);

      const modeCoverage = coverage.querySelector(".mode-coverage");
      if (modeCoverage) {
        const studyCount = new Set((progress.modeStats?.revision?.attemptedIds || []).map(Number)).size;
        const testCount = new Set((progress.modeStats?.exam?.attemptedIds || []).map(Number)).size;
        const mockCount = new Set((progress.modeStats?.mock?.attemptedIds || []).map(Number)).size;
        const signature = `${studyCount}:${testCount}:${mockCount}:${bookSummary.attemptedIds.length}`;
        if (modeCoverage.dataset.signature !== signature) {
          modeCoverage.dataset.signature = signature;
          modeCoverage.innerHTML = `
            <span>Study by Topic <strong>${studyCount}</strong></span>
            <span>Test / Timed <strong>${testCount}</strong></span>
            <span>Mock <strong>${mockCount}</strong></span>
            <span>Original Books <strong>${bookSummary.attemptedIds.length}</strong></span>
          `;
        }
      }
    }

    const grid = dashboard.querySelector(".performance-grid");
    if (grid) {
      let title = dashboard.querySelector(".performance-snapshot-title");
      if (!title) {
        title = document.createElement("div");
        title.className = "dashboard-section-title performance-snapshot-title";
        grid.before(title);
      }
      title.innerHTML = `<div><span class="dashboard-icon" aria-hidden="true">◎</span><strong>Assessment performance</strong></div><small>Study-mode checks are excluded</small>`;
      const gridSignature = `${summary.latest}:${summary.recentAverage}:${summary.best}:${summary.allTimeAverage}:${summary.trend.label}:${summary.recent.join(",")}`;
      if (grid.dataset.signature !== gridSignature) {
        grid.dataset.signature = gridSignature;
        grid.innerHTML = `
          <div data-performance-band="${performanceBand(summary.latest)}"><span>Latest assessment</span><strong>${summary.latest === null ? "—" : `${summary.latest}%`}</strong><small>${history.length ? escapeHtml(history[history.length - 1].kind) : "No completed assessment yet"}</small></div>
          <div data-performance-band="${performanceBand(summary.recentAverage)}"><span>Recent average</span><strong>${summary.recentAverage === null ? "—" : `${summary.recentAverage}%`}</strong><small>${summary.recent.length ? `Last ${summary.recent.length} assessment${summary.recent.length === 1 ? "" : "s"} · all-time ${summary.allTimeAverage}%` : "Complete an assessment to begin"}</small></div>
          <div data-performance-band="${performanceBand(summary.best)}"><span>Best assessment</span><strong>${summary.best === null ? "—" : `${summary.best}%`}</strong><small>Highest completed Test / Timed / Mock / Original Book score</small></div>
          <div class="assessment-trend-card" data-performance-band="${summary.trend.band}"><span>Recent trend</span><div class="trend-value"><strong>${summary.trend.symbol}</strong><b>${escapeHtml(summary.trend.label)}</b></div><small>${summary.trend.delta === null ? "Complete at least 2 assessments" : `${summary.trend.delta > 0 ? "+" : ""}${summary.trend.delta} points across recent assessments`}</small>${summary.recent.length ? `<div class="assessment-sparkline" aria-label="Recent assessment scores: ${summary.recent.join(", ")}">${summary.recent.map((score) => `<span style="--score:${Math.max(0, Math.min(100, score))}" title="${score}%"></span>`).join("")}</div>` : ""}</div>
        `;
      }
    }

    let learningSection = dashboard.querySelector(".learning-activity");
    const topicAnchor = dashboard.querySelector(".topic-performance") || dashboard.querySelector(".review-queue-row") || dashboard.querySelector(".progress-reset");
    if (!learningSection) {
      learningSection = document.createElement("section");
      learningSection.className = "learning-activity";
      topicAnchor?.before(learningSection);
    }
    if (learningSection) {
      const signature = `${learning.studiedQuestions}:${learning.studyChecks}:${learning.assessmentAnswers}`;
      if (learningSection.dataset.signature !== signature) {
        learningSection.dataset.signature = signature;
        learningSection.innerHTML = `
          <div class="dashboard-section-title"><div><span class="dashboard-icon" aria-hidden="true">◌</span><strong>Learning activity</strong></div><small>Study activity is shown separately from readiness</small></div>
          <div class="learning-activity-grid">
            <div class="learning-activity-item"><strong>${learning.studiedQuestions}</strong><span>Questions studied</span></div>
            <div class="learning-activity-item"><strong>${learning.studyChecks}</strong><span>Study answer checks</span></div>
            <div class="learning-activity-item"><strong>${learning.assessmentAnswers}</strong><span>Assessment answers recorded</span></div>
          </div>
        `;
      }
    }

    const reviewQueue = dashboard.querySelector(".review-queue-row");
    let topicsSection = dashboard.querySelector(".topic-performance");
    const topics = topicReadinessData(progress);
    const topicSignature = topics.map((topic) => `${topic.topic}:${topic.assessed}:${topic.accuracy}:${topic.coverage}`).join("|");
    if (!topics.length) {
      topicsSection?.remove();
    } else {
      if (!topicsSection) {
        topicsSection = document.createElement("section");
        topicsSection.className = "topic-performance";
        (reviewQueue || dashboard.querySelector(".progress-reset"))?.before(topicsSection);
      }
      if (topicsSection.dataset.signature !== topicSignature) {
        topicsSection.dataset.signature = topicSignature;
        topicsSection.innerHTML = `
          <div class="dashboard-section-title"><div><span class="dashboard-icon" aria-hidden="true">▦</span><strong>Topic readiness</strong></div><small>Assessment accuracy + coverage · priority topics first</small></div>
          <div class="topic-performance-grid">
            ${topics.map((topic) => `
              <button class="topic-performance-item" type="button" data-dashboard-topic="${escapeHtml(topic.topic)}" data-performance-band="${topic.band}" aria-label="Practise ${escapeHtml(prettyTopic(topic.topic))}">
                <span class="topic-performance-head"><strong>${escapeHtml(prettyTopic(topic.topic))}</strong><b class="${topic.sufficient ? "" : "is-insufficient"}">${topic.accuracy === null ? "—" : `${topic.accuracy}%`}</b></span>
                <span class="topic-readiness-bars">
                  <span class="topic-readiness-row"><span>Assessment</span><span class="topic-readiness-track assessment"><span style="width:${topic.accuracy === null ? 0 : Math.max(0, Math.min(100, topic.accuracy))}%"></span></span><b>${topic.accuracy === null ? "—" : `${topic.accuracy}%`}</b></span>
                  <span class="topic-readiness-row"><span>Coverage</span><span class="topic-readiness-track coverage"><span style="width:${Math.max(0, Math.min(100, topic.coverage))}%"></span></span><b>${topic.coverage}%</b></span>
                </span>
                <span class="topic-performance-meta"><span>${topic.assessed} assessed · <span class="topic-status">${escapeHtml(topic.status)}</span> · ${topic.seen}/${topic.total} seen</span><span>Practise →</span></span>
              </button>
            `).join("")}
          </div>
        `;
        topicsSection.querySelectorAll("[data-dashboard-topic]").forEach((button) => {
          button.addEventListener("click", () => setHash(["study-topic", button.dataset.dashboardTopic]));
        });
      }
    }

    if (reviewQueue) {
      let reviewTitle = dashboard.querySelector(".dashboard-review-title");
      if (!reviewTitle) {
        reviewTitle = document.createElement("div");
        reviewTitle.className = "dashboard-section-title dashboard-review-title";
        reviewQueue.before(reviewTitle);
      }
      reviewTitle.innerHTML = `<div><span class="dashboard-icon" aria-hidden="true">✓</span><strong>Review next</strong></div><small>Clear the questions most likely to benefit from another look</small>`;
      const strong = reviewQueue.querySelector("strong");
      const small = reviewQueue.querySelector("small");
      if (strong) strong.textContent = `${reviewData.total} question${reviewData.total === 1 ? "" : "s"} ready for review`;
      if (small) small.textContent = `${reviewData.incorrect} incorrect · ${reviewData.unanswered} unanswered · ${reviewData.flagged} flagged`;
    }
  }

  const sessionViewState = {
    key: null,
    mode: "continuous",
    currentQuestionId: null,
  };

  function questionIdFromCard(card) {
    return Number((card?.id || "").match(/(?:book-)?question-(\d+)$/)?.[1]) || null;
  }

  function sessionPageCards(sessionPage) {
    return sessionPage ? [...sessionPage.querySelectorAll(".question-list .question-card")] : [];
  }

  function sessionViewKey(sessionPage) {
    const cards = sessionPageCards(sessionPage);
    if (!cards.length) return null;
    const ids = cards.map(questionIdFromCard).filter(Boolean);
    const parts = hashParts();
    let variant = parts[0] || "home";
    if (sessionPage.closest("#original-book-app") && bookState.session) variant = `book:${bookState.session.mode}`;
    else if (sessionPage.closest("#autosaved-session-app")) variant = "mock:restored";
    else if (parts[0] === "exam" && topicState.timedSession && parts[1] === topicState.timedSession.topic && Number(parts[2]) === topicState.timedSession.set) variant = "topic:timed";
    return `${parts.join("|")}|${variant}|${ids.join(",")}`;
  }

  function ensureSessionViewState(sessionPage) {
    const cards = sessionPageCards(sessionPage);
    const key = sessionViewKey(sessionPage);
    if (!key || !cards.length) return sessionViewState;
    const ids = cards.map(questionIdFromCard).filter(Boolean);
    if (sessionViewState.key !== key) {
      sessionViewState.key = key;
      sessionViewState.mode = "continuous";
      sessionViewState.currentQuestionId = ids[0] || null;
    } else if (!ids.includes(Number(sessionViewState.currentQuestionId))) {
      sessionViewState.currentQuestionId = ids[0] || null;
    }
    return sessionViewState;
  }

  function resetSessionViewState() {
    sessionViewState.key = null;
    sessionViewState.mode = "continuous";
    sessionViewState.currentQuestionId = null;
  }


  // v12.7: a brand-new set must always begin at the session top / first
  // question. Mobile browsers can preserve the scroll anchor of the setup
  // card while the route swaps in a long question list, which previously
  // made some fresh sets appear at their final question. Resume flows do not
  // call this helper, so their saved question/scroll position remains intact.
  let freshSessionTopSequence = 0;
  if ("scrollRestoration" in history) {
    try { history.scrollRestoration = "manual"; } catch {}
  }

  function forceFreshSessionTopAfterRender(kind = "core") {
    const sequence = ++freshSessionTopSequence;
    const selector = kind === "book"
      ? "#original-book-app .session-page"
      : "#app:not([hidden]) .session-page";
    let attempts = 0;

    const forceTop = () => {
      if (sequence !== freshSessionTopSequence) return;
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    };

    const settle = () => {
      if (sequence !== freshSessionTopSequence) return;
      const sessionPage = document.querySelector(selector);
      const cards = sessionPage ? sessionPageCards(sessionPage) : [];
      if (!sessionPage || !cards.length) {
        attempts += 1;
        if (attempts < 60) window.setTimeout(settle, 25);
        return;
      }

      // Explicitly seed the fresh session at its first canonical question.
      // resetSessionViewState() already selects continuous mode, but setting
      // the ID here makes the invariant robust if an old DOM is still being
      // replaced while the route changes.
      ensureSessionViewState(sessionPage);
      sessionViewState.currentQuestionId = questionIdFromCard(cards[0]);
      applySessionQuestionView(sessionPage, false);
      sessionPage.classList.add("fresh-session-scroll-stabilizing");

      forceTop();
      requestAnimationFrame(() => {
        forceTop();
        requestAnimationFrame(forceTop);
      });
      window.setTimeout(forceTop, 60);
      window.setTimeout(forceTop, 140);
      window.setTimeout(() => {
        forceTop();
        sessionPage.classList.remove("fresh-session-scroll-stabilizing");
      }, 260);
    };

    // Clear the old page position immediately, then repeat after the new
    // session DOM exists. Using auto rather than smooth prevents a running
    // scroll animation from being interrupted by the route render.
    forceTop();
    requestAnimationFrame(settle);
  }

  function restoreQuestionViewFromDraft(draft) {
    const sessionPage = document.querySelector("#autosaved-session-app .session-page, #original-book-app .session-page, #app:not([hidden]) .session-page");
    if (!sessionPage) return;
    ensureSessionViewState(sessionPage);
    sessionViewState.mode = draft?.viewMode === "one" ? "one" : "continuous";
    const ids = sessionPageCards(sessionPage).map(questionIdFromCard).filter(Boolean);
    const preferred = Number(draft?.currentQuestionId);
    sessionViewState.currentQuestionId = ids.includes(preferred) ? preferred : ids[0] || null;
    applySessionQuestionView(sessionPage, false);
  }

  function currentQuestionIdForDraft(root = document) {
    const sessionPage = root.matches?.(".session-page") ? root : root.querySelector?.(".session-page");
    if (!sessionPage) return currentVisibleQuestionId(root);
    ensureSessionViewState(sessionPage);
    if (sessionViewState.mode === "one" && sessionViewState.currentQuestionId) return Number(sessionViewState.currentQuestionId);
    return currentVisibleQuestionId(sessionPage);
  }

  function currentViewModeForDraft(root = document) {
    const sessionPage = root.matches?.(".session-page") ? root : root.querySelector?.(".session-page");
    if (!sessionPage) return "continuous";
    ensureSessionViewState(sessionPage);
    return sessionViewState.mode;
  }

  function scrollQuestionToSessionTop(card, behavior = "auto") {
    if (!card) return;
    const headerHeight = Math.ceil(document.querySelector(".site-header")?.getBoundingClientRect().height || 0);
    const top = Math.max(0, card.getBoundingClientRect().top + window.scrollY - headerHeight - 12);
    window.scrollTo({ top, behavior });
  }

  function applySessionQuestionView(sessionPage, shouldScroll = false) {
    if (!sessionPage) return;
    const cards = sessionPageCards(sessionPage);
    if (!cards.length) return;
    const state = ensureSessionViewState(sessionPage);
    const ids = cards.map(questionIdFromCard);
    let index = Math.max(0, ids.indexOf(Number(state.currentQuestionId)));
    if (index < 0) index = 0;
    state.currentQuestionId = ids[index];
    const oneByOne = state.mode === "one";
    sessionPage.classList.toggle("one-by-one-view", oneByOne);

    cards.forEach((card, cardIndex) => {
      card.hidden = oneByOne && cardIndex !== index;
      card.setAttribute("aria-hidden", card.hidden ? "true" : "false");
    });

    const navigator = sessionPage.querySelector(".question-nav");
    if (navigator) {
      navigator.querySelectorAll("[data-question-view]").forEach((button) => {
        const active = button.dataset.questionView === state.mode;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      const step = navigator.querySelector(".question-step-controls");
      if (step) {
        step.hidden = !oneByOne;
        const previous = step.querySelector("[data-question-prev]");
        const next = step.querySelector("[data-question-next]");
        const counter = step.querySelector("[data-question-step-count]");
        if (previous) previous.disabled = index <= 0;
        if (next) next.disabled = index >= cards.length - 1;
        if (counter) counter.textContent = `${index + 1} / ${cards.length}`;
      }
      [...navigator.querySelectorAll(".question-palette button")].forEach((button, buttonIndex) => button.classList.toggle("current-view", oneByOne && buttonIndex === index));
    }

    if (shouldScroll && oneByOne) scrollQuestionToSessionTop(cards[index]);
  }

  function moveOneQuestion(sessionPage, delta) {
    const cards = sessionPageCards(sessionPage);
    if (!cards.length) return;
    const state = ensureSessionViewState(sessionPage);
    const ids = cards.map(questionIdFromCard);
    let index = Math.max(0, ids.indexOf(Number(state.currentQuestionId)));
    index = Math.max(0, Math.min(cards.length - 1, index + delta));
    state.currentQuestionId = ids[index];
    applySessionQuestionView(sessionPage, true);
    scheduleSessionAutosave("question-position");
  }

  function installQuestionViewControls(navigator) {
    const sessionPage = navigator.closest(".session-page");
    if (!sessionPage) return;
    ensureSessionViewState(sessionPage);
    const palette = navigator.querySelector(".question-palette");
    if (!navigator.querySelector(".question-view-control")) {
      const control = document.createElement("div");
      control.className = "question-view-control";
      control.setAttribute("role", "group");
      control.setAttribute("aria-label", "Question view");
      control.innerHTML = '<button type="button" data-question-view="continuous">Continuous</button><button type="button" data-question-view="one">One by one</button>';
      if (palette) palette.before(control); else navigator.appendChild(control);
    }
    if (!navigator.querySelector(".question-step-controls")) {
      const step = document.createElement("div");
      step.className = "question-step-controls";
      step.hidden = true;
      step.innerHTML = '<button type="button" data-question-prev aria-label="Previous question">← Previous</button><span data-question-step-count aria-live="polite"></span><button type="button" data-question-next aria-label="Next question">Next →</button>';
      if (palette) palette.after(step); else navigator.appendChild(step);
    }
    if (navigator.dataset.questionViewEvents !== "true") {
      navigator.dataset.questionViewEvents = "true";
      navigator.addEventListener("click", (event) => {
        const sessionPage = navigator.closest(".session-page");
        if (!sessionPage) return;
        const viewButton = event.target.closest("[data-question-view]");
        if (viewButton) {
          event.preventDefault();
          event.stopPropagation();
          ensureSessionViewState(sessionPage);
          if (viewButton.dataset.questionView === "one" && sessionViewState.mode !== "one") {
            sessionViewState.currentQuestionId = currentVisibleQuestionId(sessionPage) || sessionPageCards(sessionPage).map(questionIdFromCard).filter(Boolean)[0] || null;
          }
          sessionViewState.mode = viewButton.dataset.questionView === "one" ? "one" : "continuous";
          applySessionQuestionView(sessionPage, sessionViewState.mode === "one");
          scheduleSessionAutosave("view-mode");
          return;
        }
        const previous = event.target.closest("[data-question-prev]");
        if (previous) {
          event.preventDefault();
          event.stopPropagation();
          moveOneQuestion(sessionPage, -1);
          return;
        }
        const next = event.target.closest("[data-question-next]");
        if (next) {
          event.preventDefault();
          event.stopPropagation();
          moveOneQuestion(sessionPage, 1);
          return;
        }
        const paletteButton = event.target.closest(".question-palette button");
        if (paletteButton && sessionViewState.mode === "one") {
          const buttons = [...navigator.querySelectorAll(".question-palette button")];
          const cards = sessionPageCards(sessionPage);
          const index = buttons.indexOf(paletteButton);
          if (index >= 0 && cards[index]) {
            sessionViewState.currentQuestionId = questionIdFromCard(cards[index]);
            applySessionQuestionView(sessionPage, true);
            scheduleSessionAutosave("question-position");
          }
        }
      });
    }
    applySessionQuestionView(sessionPage, false);
  }

  function enhanceQuestionNavigators(root) {
    root.querySelectorAll(".question-nav").forEach((navigator) => {
      navigator.classList.add("floating-ready");
      const heading = navigator.querySelector(".question-nav-heading");
      if (heading && !heading.querySelector(".navigator-toggle")) {
        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "navigator-toggle";
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "Questions ▴";
        toggle.addEventListener("click", (event) => {
          event.stopPropagation();
          const open = navigator.classList.toggle("is-open");
          toggle.setAttribute("aria-expanded", String(open));
          toggle.textContent = open ? "Close ▾" : "Questions ▴";
        });
        heading.appendChild(toggle);
      }
      if (navigator.dataset.cardTapOpen !== "true") {
        navigator.dataset.cardTapOpen = "true";
        navigator.addEventListener("click", (event) => {
          if (!window.matchMedia("(max-width: 780px)").matches || navigator.classList.contains("is-open")) return;
          if (event.target.closest("button, a, input, select, textarea, label")) return;
          navigator.classList.add("is-open");
          const toggle = navigator.querySelector(".navigator-toggle");
          if (toggle) {
            toggle.setAttribute("aria-expanded", "true");
            toggle.textContent = "Close ▾";
          }
        });
      }
      installQuestionViewControls(navigator);
    });
  }

  function sessionQuestionCards(control) {
    const sessionPage = control.closest(".session-page");
    return sessionPage ? [...sessionPage.querySelectorAll(".question-list .question-card")] : [];
  }

  function enhanceResultQuestionNumbers(root) {
    root.querySelectorAll(".session-page .result-groups button").forEach((button) => {
      const questionId = button.dataset.sessionQuestionId || button.textContent.trim();
      const cards = sessionQuestionCards(button);
      const position = cards.findIndex((card) => card.id === `question-${questionId}`);
      if (position < 0) return;
      button.dataset.sessionQuestionId = questionId;
      button.textContent = String(position + 1);
      button.setAttribute("aria-label", `Review question ${position + 1}`);
      button.title = `Question ${position + 1}`;
    });
  }

  let mobileQuestionNavigationFrame = null;

  function mobileQuestionTarget(control) {
    if (control.matches("[data-book-jump]")) return document.getElementById(`book-question-${control.dataset.bookJump}`);
    const cards = sessionQuestionCards(control);
    if (!cards.length) return null;
    if (control.closest(".result-groups")) {
      const questionId = control.dataset.sessionQuestionId || control.textContent.trim();
      return cards.find((card) => card.id === `question-${questionId}`) || null;
    }
    const palette = control.closest(".question-palette");
    if (!palette) return null;
    const position = [...palette.querySelectorAll("button")].indexOf(control);
    return position >= 0 ? cards[position] || null : null;
  }

  function installReliableMobileQuestionNavigation() {
    if (document.documentElement.dataset.mobileQuestionNavigation === "true") return;
    document.documentElement.dataset.mobileQuestionNavigation = "true";
    document.addEventListener("click", (event) => {
      if (!window.matchMedia("(max-width: 780px)").matches) return;
      const control = event.target.closest(".question-nav .question-palette button, .result-groups button, [data-book-jump]");
      if (!control) return;
      const target = mobileQuestionTarget(control);
      if (!target) return;
      event.preventDefault();
      if (mobileQuestionNavigationFrame) window.cancelAnimationFrame(mobileQuestionNavigationFrame);
      mobileQuestionNavigationFrame = window.requestAnimationFrame(() => {
        mobileQuestionNavigationFrame = null;
        const headerHeight = Math.ceil(document.querySelector(".site-header")?.getBoundingClientRect().height || 0);
        const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerHeight - 12);
        window.scrollTo(0, top);
        document.querySelectorAll(".question-card.mobile-navigation-target").forEach((card) => card.classList.remove("mobile-navigation-target"));
        target.classList.add("mobile-navigation-target");
        window.setTimeout(() => target.classList.remove("mobile-navigation-target"), 900);
      });
    });
  }

  let mockTimerEnabled = false;
  let mockTimerMinutes = 60;
  let mockTimerInterval = null;
  let mockTimerDeadline = null;

  function stopMockTimer() {
    if (mockTimerInterval) window.clearInterval(mockTimerInterval);
    mockTimerInterval = null;
    mockTimerDeadline = null;
    document.getElementById("mock-live-timer")?.remove();
  }

  function addMockTimerBuilder(root) {
    const builder = root.querySelector(".mock-builder");
    if (!builder || builder.querySelector("#mock-timer-builder")) return;
    const panel = document.createElement("section");
    panel.id = "mock-timer-builder";
    panel.className = "builder-panel mock-timer-panel";
    panel.innerHTML = `
      <div class="builder-step"><span>4</span><div><h2>Timer</h2><p>Choose whether this mock should submit automatically when time runs out.</p></div></div>
      <div class="timer-builder-controls">
        <label class="switch-row">
          <input id="mock-use-timer" type="checkbox" ${mockTimerEnabled ? "checked" : ""}>
          <span><strong>Use timer</strong><small>The paper auto-submits at zero; unanswered questions count as incorrect.</small></span>
        </label>
        <label class="timer-select"><span>Time limit</span><select id="mock-timer-minutes" ${mockTimerEnabled ? "" : "disabled"}>${timerChoices.map((minutes) => `<option value="${minutes}" ${minutes === mockTimerMinutes ? "selected" : ""}>${minutes} minutes</option>`).join("")}</select></label>
      </div>
    `;
    const generateButton = [...builder.querySelectorAll("button")].find((button) => button.textContent.trim() === "Generate mock exam");
    builder.insertBefore(panel, generateButton || null);
    panel.querySelector("#mock-use-timer").addEventListener("change", (event) => {
      mockTimerEnabled = event.target.checked;
      panel.querySelector("#mock-timer-minutes").disabled = !mockTimerEnabled;
    });
    panel.querySelector("#mock-timer-minutes").addEventListener("change", (event) => {
      mockTimerMinutes = Number(event.target.value);
    });
  }

  function submitMockAutomatically() {
    const button = [...document.querySelectorAll("button")].find((candidate) => candidate.textContent.trim() === "Submit mock" && candidate.offsetParent !== null);
    if (!button) return;
    const originalConfirm = window.confirm;
    window.confirm = () => true;
    try {
      button.click();
    } finally {
      window.confirm = originalConfirm;
    }
  }

  function startMockTimerIfNeeded(root) {
    const inMock = hashParts()[0] === "mock";
    const session = root.querySelector(".session-page .session-heading");
    const navigator = root.querySelector(".session-page .question-nav");
    const submitted = Boolean(root.querySelector(".result-summary"));
    if (!inMock || !session || !navigator || submitted) {
      if (submitted || !inMock || !session || !navigator) stopMockTimer();
      return;
    }
    if (!mockTimerEnabled || mockTimerInterval) return;

    if (!mockTimerDeadline) mockTimerDeadline = Date.now() + mockTimerMinutes * 60 * 1000;
    const timer = document.createElement("div");
    timer.id = "mock-live-timer";
    timer.className = "session-timer";
    timer.setAttribute("role", "timer");
    timer.innerHTML = `<small>Time remaining</small><strong>${formatClock(mockTimerDeadline - Date.now())}</strong>`;
    navigator.insertBefore(timer, navigator.querySelector(".question-palette"));

    const tick = () => {
      const remaining = mockTimerDeadline - Date.now();
      const current = document.getElementById("mock-live-timer");
      if (!current) {
        stopMockTimer();
        return;
      }
      current.querySelector("strong").textContent = formatClock(remaining);
      current.classList.toggle("is-urgent", remaining <= 60 * 1000);
      if (remaining <= 0) {
        stopMockTimer();
        submitMockAutomatically();
      }
    };
    tick();
    mockTimerInterval = window.setInterval(tick, 1000);
  }

  const topicState = {
    minutes: 60,
    timedSession: null,
    timerInterval: null,
  };


  function readStudySessions() {
    try {
      const parsed = JSON.parse(localStorage.getItem(studySessionsStorageKey) || "null");
      return parsed && parsed.version === 1 && parsed.sessions && typeof parsed.sessions === "object"
        ? parsed.sessions
        : {};
    } catch {
      return {};
    }
  }

  function studyTopicKey(topic, set) {
    return `topic|${topic}|${Number(set)}`;
  }

  function studyBookKey(bookTitle, groupName) {
    return `book|${bookTitle}|${groupName}`;
  }

  function studyKeyForDraft(draft) {
    if (!draft) return null;
    if (draft.kind === "revision" && draft.route?.[1] && draft.route?.[2]) return studyTopicKey(draft.route[1], draft.route[2]);
    if (draft.kind === "book" && draft.mode === "study" && draft.bookTitle && draft.groupName) return studyBookKey(draft.bookTitle, draft.groupName);
    return null;
  }

  function readStudySession(key) {
    const draft = readStudySessions()[key];
    if (!draft || draft.version !== 1 || !Array.isArray(draft.questionIds)) return null;
    return draft;
  }

  function writeStudySession(draft) {
    const key = studyKeyForDraft(draft);
    if (!key) return;
    const sessions = readStudySessions();
    sessions[key] = { ...draft, savedAt: Number(draft.savedAt) || Date.now(), studyKey: key };
    try {
      localStorage.setItem(studySessionsStorageKey, JSON.stringify({ version: 1, sessions }));
    } catch {}
  }

  function deleteStudySession(key) {
    const sessions = readStudySessions();
    if (!sessions[key]) return;
    delete sessions[key];
    try {
      if (Object.keys(sessions).length) localStorage.setItem(studySessionsStorageKey, JSON.stringify({ version: 1, sessions }));
      else localStorage.removeItem(studySessionsStorageKey);
    } catch {}
  }

  function deleteStudySessionsForTopic(topic) {
    const sessions = readStudySessions();
    let changed = false;
    Object.entries(sessions).forEach(([key, draft]) => {
      if ((draft.kind === "revision" && draft.route?.[1] === topic) || (draft.questionIds || []).some((id) => questionById.get(Number(id))?.category === topic)) {
        delete sessions[key];
        changed = true;
      }
    });
    if (!changed) return;
    try {
      if (Object.keys(sessions).length) localStorage.setItem(studySessionsStorageKey, JSON.stringify({ version: 1, sessions }));
      else localStorage.removeItem(studySessionsStorageKey);
    } catch {}
  }

  function studyProgressLabel(draft) {
    if (!draft) return "";
    const checked = Array.isArray(draft.revealedIds) ? draft.revealedIds.length : 0;
    const total = Array.isArray(draft.questionIds) ? draft.questionIds.length : 0;
    const answered = draft.answers ? Object.keys(draft.answers).length : 0;
    const progress = checked ? `${checked}/${total} checked` : `${answered}/${total} answered`;
    return `${progress} · ${savedTimeLabel(draft.savedAt)}`;
  }

  function putDraftIntoActiveAutosave(draft) {
    if (!draft) return false;
    try {
      localStorage.setItem(sessionAutosaveStorageKey, JSON.stringify({ ...draft, savedAt: Number(draft.savedAt) || Date.now() }));
      restoredSessionId = null;
      return true;
    } catch {
      return false;
    }
  }

  function stopTopicTimer(clearSession = false) {
    if (topicState.timerInterval) window.clearInterval(topicState.timerInterval);
    topicState.timerInterval = null;
    document.getElementById("topic-live-timer")?.remove();
    if (clearSession) topicState.timedSession = null;
  }

  function topicShell(content) {
    return `
      <div class="site-shell">
        <header class="site-header">
          <div class="header-inner">
            <button class="brand" type="button" data-topic-nav="home" aria-label="Final SBAs home"><span class="brand-mark">F</span><span><strong>Final SBAs</strong><small>${questions.length.toLocaleString()} questions</small></span></button>
            <nav class="main-nav" aria-label="Study modes"><button data-topic-nav="study-topic">Study by Topic</button><button data-topic-nav="mock">Mock exam</button><button data-topic-nav="books">Original books</button><button data-topic-nav="discussions">Discussions</button></nav>
          </div>
        </header>
        ${content}
        <footer class="site-footer"><div class="page-width footer-inner"><div><strong>Final SBAs</strong><span>Focused practice for the Final FRCA.</span></div><p>“And if all the trees on earth were pens and the ocean [were ink], replenished hereafter by seven more oceans, the words of Allah would not be exhausted. Indeed, Allah is Exalted in Might and Wise.” (Al-Quran 31:27)</p></div></footer>
      </div>
    `;
  }

  function topicBreadcrumb(items) {
    return `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${items.map((item, index) => `<li>${item.path ? `<button type="button" data-topic-path="${escapeHtml(item.path)}">${escapeHtml(item.label)}</button>` : `<span ${index === items.length - 1 ? 'aria-current="page"' : ""}>${escapeHtml(item.label)}</span>`}</li>`).join("")}</ol></nav>`;
  }

  function renderTopicBrowser(parts) {
    const topic = topics.includes(parts[1]) ? parts[1] : null;
    const availableSets = topic ? setsForTopic(topic) : [];

    if (!topic) {
      return topicShell(`
        <main class="page-width inner-page book-page">
          ${topicBreadcrumb([{ label: "Home", path: "home" }, { label: "Study by Topic" }])}
          <div class="page-heading"><p class="eyebrow">Study by Topic</p><h1>Choose a topic</h1><p>Select a subject area, then choose a set and how you want to practise it.</p></div>
          <div class="book-grid">${topics.map((item, index) => {
            const sets = setsForTopic(item);
            const count = sets.reduce((sum, entry) => sum + entry.count, 0);
            return `<button class="book-card" type="button" data-select-topic="${escapeHtml(item)}"><small>Topic ${String(index + 1).padStart(2, "0")}</small><strong>${escapeHtml(prettyTopic(item))}</strong><span>${count} questions · ${sets.length} ${sets.length === 1 ? "set" : "sets"}</span><b>Choose this topic →</b></button>`;
          }).join("")}</div>
        </main>
      `);
    }

    return topicShell(`
      <main class="page-width inner-page book-page">
        ${topicBreadcrumb([{ label: "Home", path: "home" }, { label: "Study by Topic", path: "study-topic" }, { label: prettyTopic(topic) }])}
        <div class="page-heading"><p class="eyebrow">Study by Topic</p><h1>${escapeHtml(prettyTopic(topic))}</h1><p>Select a mode for each set, then press the Start button. Timed mode will ask for a duration before starting.</p></div>
        <div class="book-grid">${availableSets.map((item) => `
          <article class="paper-card topic-set-card">
            <small>Set ${item.set}</small>
            <h2>${escapeHtml(prettyTopic(topic))} · Set ${item.set}</h2>
            <p>${item.count} questions from this topic.</p>
            ${(() => {
              const savedStudy = readStudySession(studyTopicKey(topic, item.set));
              return `<div class="topic-set-actions" data-topic-set-controls="${item.set}" aria-label="Session options for Set ${item.set}">
                <div class="topic-mode-choice-grid" role="radiogroup" aria-label="Choose mode for Set ${item.set}">
                  <label class="topic-mode-choice study"><input type="radio" name="topic-mode-${item.set}" value="study" checked><strong>Study mode</strong><span>Immediate feedback &amp; explanations</span></label>
                  <label class="topic-mode-choice test"><input type="radio" name="topic-mode-${item.set}" value="test"><strong>Test Yourself</strong><span>Submit the whole set</span></label>
                  <label class="topic-mode-choice timed"><input type="radio" name="topic-mode-${item.set}" value="timed"><strong>Timed mode</strong><span>Auto-submit at zero</span></label>
                </div>
                <div class="topic-start-actions">
                  <label class="timer-select topic-timer-select" data-topic-timer-wrap hidden><span>Time limit</span><select id="topic-time-${item.set}" data-topic-minutes="${item.set}" aria-label="Time limit for Set ${item.set}">${timerChoices.map((minutes) => `<option value="${minutes}" ${minutes === topicState.minutes ? "selected" : ""}>${minutes} minutes</option>`).join("")}</select></label>
                  ${savedStudy ? `<div class="study-resume-options" data-topic-study-resume><div><small>Study session in progress</small><strong>Continue where you left off</strong><span>${escapeHtml(studyProgressLabel(savedStudy))}</span></div><button class="primary-button" type="button" data-continue-topic-study="${item.set}">Continue</button></div>` : ""}
                  <button class="${savedStudy ? "secondary-button" : "primary-button"} topic-start-button" type="button" data-start-topic-session="${item.set}">${savedStudy ? "Start new study session" : "Start study mode"}</button>
                </div>
              </div>`;
            })()}
          </article>
        `).join("")}</div>
      </main>
    `);
  }

  function renderTopicMode() {
    const parts = hashParts();
    const active = parts[0] === "study-topic";
    let custom = document.getElementById("study-topic-app");
    if (!active) {
      if (appRoot && parts[0] !== "books") appRoot.hidden = false;
      custom?.remove();
      return;
    }
    stopMockTimer();
    stopTopicTimer(true);
    if (appRoot) appRoot.hidden = true;
    if (!custom) {
      custom = document.createElement("div");
      custom.id = "study-topic-app";
      document.body.appendChild(custom);
    }
    custom.innerHTML = renderTopicBrowser(parts);
    enhanceSourceAcknowledgement(custom);
  }

  function submitTopicAutomatically() {
    const button = [...document.querySelectorAll(".session-page button")].find((candidate) => candidate.textContent.trim() === "Submit set" && candidate.offsetParent !== null);
    if (!button) return;
    const originalConfirm = window.confirm;
    window.confirm = () => true;
    try {
      button.click();
    } finally {
      window.confirm = originalConfirm;
    }
  }

  function startTopicTimerIfNeeded(root) {
    const session = topicState.timedSession;
    const parts = hashParts();
    const matches = Boolean(session && parts[0] === "exam" && parts[1] === session.topic && Number(parts[2]) === session.set);
    if (!matches) {
      if (session && parts[0] !== "study-topic") stopTopicTimer(true);
      return;
    }

    const heading = root.querySelector(".session-page .session-heading");
    const navigator = root.querySelector(".session-page .question-nav");
    const submitted = Boolean(root.querySelector(".result-summary"));
    if (heading) {
      const eyebrow = heading.querySelector(".eyebrow");
      if (eyebrow) eyebrow.textContent = "Timed mode";
    }
    if (submitted) {
      session.completed = true;
      stopTopicTimer(false);
      return;
    }
    if (session.completed || !heading || !navigator || topicState.timerInterval) return;

    if (!session.deadline) session.deadline = Date.now() + session.minutes * 60 * 1000;
    const timer = document.createElement("div");
    timer.id = "topic-live-timer";
    timer.className = "session-timer";
    timer.setAttribute("role", "timer");
    timer.innerHTML = `<small>Time remaining</small><strong>${formatClock(session.deadline - Date.now())}</strong>`;
    navigator.insertBefore(timer, navigator.querySelector(".question-palette"));

    const tick = () => {
      const remaining = session.deadline - Date.now();
      const current = document.getElementById("topic-live-timer");
      if (!current) {
        stopTopicTimer(false);
        return;
      }
      current.querySelector("strong").textContent = formatClock(remaining);
      current.classList.toggle("is-urgent", remaining <= 60 * 1000);
      if (remaining <= 0) {
        session.completed = true;
        stopTopicTimer(false);
        submitTopicAutomatically();
      }
    };
    tick();
    topicState.timerInterval = window.setInterval(tick, 1000);
  }

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!target.closest("#study-topic-app")) return;
    const nav = target.closest("[data-topic-nav]");
    if (nav) {
      const destination = nav.dataset.topicNav;
      setHash(destination === "home" ? [] : [destination]);
      return;
    }
    const pathButton = target.closest("[data-topic-path]");
    if (pathButton) {
      const path = pathButton.dataset.topicPath;
      if (path === "home") setHash([]);
      else if (path === "study-topic") setHash(["study-topic"]);
      else if (path.startsWith("topic:")) setHash(["study-topic", path.slice(6)]);
      return;
    }
    const topicButton = target.closest("[data-select-topic]");
    if (topicButton) {
      setHash(["study-topic", topicButton.dataset.selectTopic]);
      return;
    }
    const continueStudy = target.closest("[data-continue-topic-study]");
    if (continueStudy) {
      const parts = hashParts();
      const topic = topics.includes(parts[1]) ? parts[1] : null;
      const set = Number(continueStudy.dataset.continueTopicStudy);
      const draft = topic ? readStudySession(studyTopicKey(topic, set)) : null;
      if (!topic || !draft || !putDraftIntoActiveAutosave(draft)) return;
      stopTopicTimer(true);
      setHash(["revision", topic, set]);
      return;
    }
    const startButton = target.closest("[data-start-topic-session]");
    if (startButton) {
      const parts = hashParts();
      const topic = topics.includes(parts[1]) ? parts[1] : null;
      const set = Number(startButton.dataset.startTopicSession);
      const controls = startButton.closest("[data-topic-set-controls]");
      const mode = controls?.querySelector('input[type="radio"]:checked')?.value || "study";
      if (!topic || !setsForTopic(topic).some((item) => item.set === set)) return;
      clearSessionAutosave();
      resetSessionViewState();
      if (mode === "study") deleteStudySession(studyTopicKey(topic, set));
      if (mode === "timed") {
        const minutes = Number(controls?.querySelector("[data-topic-minutes]")?.value) || topicState.minutes;
        topicState.minutes = minutes;
        topicState.timedSession = { topic, set, minutes, deadline: null, completed: false };
        setHash(["exam", topic, set]);
      } else {
        stopTopicTimer(true);
        setHash([mode === "study" ? "revision" : "exam", topic, set]);
      }
      forceFreshSessionTopAfterRender("core");
    }
  });

  document.addEventListener("change", (event) => {
    if (!event.target.closest("#study-topic-app")) return;
    if (event.target.matches("[data-topic-minutes]")) topicState.minutes = Number(event.target.value);
    if (event.target.matches('[data-topic-set-controls] input[type="radio"]')) {
      const controls = event.target.closest("[data-topic-set-controls]");
      const mode = event.target.value;
      const timerWrap = controls?.querySelector("[data-topic-timer-wrap]");
      const resume = controls?.querySelector("[data-topic-study-resume]");
      const start = controls?.querySelector("[data-start-topic-session]");
      if (timerWrap) timerWrap.hidden = mode !== "timed";
      if (resume) resume.hidden = mode !== "study";
      if (start) {
        const hasSavedStudy = Boolean(controls.querySelector("[data-topic-study-resume]"));
        start.textContent = mode === "study"
          ? (hasSavedStudy ? "Start new study session" : "Start study mode")
          : mode === "test" ? "Start Test Yourself" : "Start timed mode";
        start.className = `${mode === "study" && hasSavedStudy ? "secondary-button" : "primary-button"} topic-start-button`;
      }
    }
  });

  const bookState = {
    mode: "study",
    minutes: 60,
    session: null,
    timerInterval: null,
    timerDeadline: null,
  };

  function stopBookTimer() {
    if (bookState.timerInterval) window.clearInterval(bookState.timerInterval);
    bookState.timerInterval = null;
    bookState.timerDeadline = null;
  }

  function bookShell(content) {
    return `
      <div class="site-shell">
        <header class="site-header">
          <div class="header-inner">
            <button class="brand" type="button" data-book-nav="home" aria-label="Final SBAs home"><span class="brand-mark">F</span><span><strong>Final SBAs</strong><small>${questions.length.toLocaleString()} questions</small></span></button>
            <nav class="main-nav" aria-label="Study modes"><button data-book-nav="study-topic">Study by Topic</button><button data-book-nav="mock">Mock exam</button><button data-book-nav="books">Original books</button><button data-book-nav="discussions">Discussions</button></nav>
          </div>
        </header>
        ${content}
        <footer class="site-footer"><div class="page-width footer-inner"><div><strong>Final SBAs</strong><span>Focused practice for the Final FRCA.</span></div><p>“And if all the trees on earth were pens and the ocean [were ink], replenished hereafter by seven more oceans, the words of Allah would not be exhausted. Indeed, Allah is Exalted in Might and Wise.” (Al-Quran 31:27)</p></div></footer>
      </div>
    `;
  }

  function breadcrumb(items) {
    return `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${items.map((item, index) => `<li>${item.path ? `<button type="button" data-book-path="${escapeHtml(item.path)}">${escapeHtml(item.label)}</button>` : `<span ${index === items.length - 1 ? 'aria-current="page"' : ""}>${escapeHtml(item.label)}</span>`}</li>`).join("")}</ol></nav>`;
  }

  function findBook(title) {
    return books.find((book) => book.title === title);
  }

  function findGroup(book, name) {
    return book && book.groups.find((group) => group.name === name);
  }

  function renderBookBrowser(parts) {
    const book = parts[1] ? findBook(parts[1]) : null;
    const group = book && parts[2] ? findGroup(book, parts[2]) : null;

    if (!book) {
      return bookShell(`
        <main class="page-width inner-page book-page">
          ${breadcrumb([{ label: "Home", path: "home" }, { label: "Original Book Question Set" }])}
          <div class="page-heading"><p class="eyebrow">Original source order</p><h1>Choose a book</h1><p>Select one of the five supplied source books, then choose its original paper, set or chapter group.</p></div>
          <div class="book-grid">${books.map((item, index) => `<button class="book-card" type="button" data-select-book="${escapeHtml(item.title)}"><small>Book ${String(index + 1).padStart(2, "0")}</small><strong>${escapeHtml(item.title)}</strong><span>${item.questions.length} questions · ${item.groups.length} ${item.groups.length === 1 ? "set" : "sets / papers"}</span><b>Choose this book →</b></button>`).join("")}</div>
        </main>
      `);
    }

    if (!group) {
      return bookShell(`
        <main class="page-width inner-page book-page">
          ${breadcrumb([{ label: "Home", path: "home" }, { label: "Original books", path: "books" }, { label: book.shortTitle }])}
          <div class="page-heading"><p class="eyebrow">Original Book Question Set</p><h1>${escapeHtml(book.title)}</h1><p>${book.questions.length} matched questions arranged in the source book’s page order.</p></div>
          <div class="book-grid">${book.groups.map((item, index) => `<article class="paper-card"><small>${String(index + 1).padStart(2, "0")}</small><h2>${escapeHtml(item.name)}</h2><p>${item.questions.length} questions · begins on source PDF page ${item.firstPage}</p><button class="primary-button" type="button" data-select-group="${escapeHtml(item.name)}">Choose ${escapeHtml(item.name)}</button></article>`).join("")}</div>
        </main>
      `);
    }

    const savedStudy = readStudySession(studyBookKey(book.title, group.name));
    return bookShell(`
      <main class="page-width inner-page book-page">
        ${breadcrumb([{ label: "Home", path: "home" }, { label: "Original books", path: "books" }, { label: book.shortTitle, path: `book:${book.title}` }, { label: group.name }])}
        <div class="page-heading"><p class="eyebrow">Original Book Question Set</p><h1>${escapeHtml(group.name)}</h1><p>${escapeHtml(book.title)} · ${group.questions.length} questions in original source order.</p></div>
        <section class="book-setup" aria-labelledby="book-mode-heading">
          <div><p class="eyebrow">Session options</p><h2 id="book-mode-heading">Choose how to practise</h2></div>
          <div class="mode-choice-grid">
            <label class="mode-choice"><input type="radio" name="book-mode" value="study" ${bookState.mode === "study" ? "checked" : ""}><strong>Study mode</strong><small>Check each answer immediately and open the original book explanation.</small></label>
            <label class="mode-choice"><input type="radio" name="book-mode" value="test" ${bookState.mode === "test" ? "checked" : ""}><strong>Test Yourself</strong><small>Submit the whole original set before answers and explanations are revealed.</small></label>
            <label class="mode-choice"><input type="radio" name="book-mode" value="timed" ${bookState.mode === "timed" ? "checked" : ""}><strong>Timed mode</strong><small>Work through the set against a countdown; it auto-submits at zero.</small></label>
          </div>
          ${bookState.mode === "study" && savedStudy ? `<div class="study-resume-options"><div><small>Study session in progress</small><strong>Continue where you left off</strong><span>${escapeHtml(studyProgressLabel(savedStudy))}</span></div><button class="primary-button" type="button" data-continue-book-study>Continue</button></div>` : ""}
          <div class="setup-actions">
            <label class="timer-select" ${bookState.mode === "timed" ? "" : 'style="visibility:hidden"'}><span>Time limit</span><select id="book-timer-minutes">${timerChoices.map((minutes) => `<option value="${minutes}" ${minutes === bookState.minutes ? "selected" : ""}>${minutes} minutes</option>`).join("")}</select></label>
            <button class="${bookState.mode === "study" && savedStudy ? "secondary-button" : "primary-button"} large-button" type="button" data-start-book-session>${bookState.mode === "study" ? (savedStudy ? "Start new study session" : "Start study mode") : bookState.mode === "test" ? "Start Test Yourself" : "Start timed mode"}</button>
          </div>
        </section>
      </main>
    `);
  }

  function resultFor(session) {
    const result = { correct: [], wrong: [], unanswered: [] };
    session.questions.forEach((question) => {
      const answer = session.answers[question.id];
      if (!answer) result.unanswered.push(question);
      else if (isOriginalCorrect(question, answer)) result.correct.push(question);
      else result.wrong.push(question);
    });
    return result;
  }

  function explanationHtml(question) {
    const source = question.original_source || {};
    const paragraphs = cleanParagraphs(source.original_answer_explanation);
    const imageUrls = source.explanation_image_urls || [];
    return `
      <section class="book-explanation" data-book-explanation-for="${question.id}" aria-label="Original book explanation for question ${question.id}">
        <p class="eyebrow">Original book answer</p>
        <h3>Explanation reproduced from the source</h3>
        <p class="source-line">${escapeHtml(source.book_title)} · ${escapeHtml(source.source_group)} · Question ${escapeHtml(source.source_question_number)} · ${escapeHtml(sourcePageLabel(source))}</p>
        <div class="original-explanation-text">${paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}</div>
        ${imageUrls.length ? `<div class="explanation-image-grid">${imageUrls.map((url, index) => `<img src="${escapeHtml(url)}" alt="${imageUrls.length > 1 ? `Explanation figure ${index + 1}` : "Explanation figure"}" loading="lazy" decoding="async">`).join("")}</div>` : ""}
        <p class="ai-caveat">${escapeHtml(question.ai_caveat || "This transcription and interface were prepared with AI assistance and require independent checking against the original source and current clinical guidance.")}</p>
      </section>
    `;
  }

  function questionVisualHtml(question) {
    const visual = question.visual_content || {};
    return `${visual.image_url ? `<div class="question-visual"><img src="${escapeHtml(visual.image_url)}" alt="Clinical question image" loading="lazy" decoding="async"></div>` : ""}${visual.responsive_html ? `<div class="question-visual"><div class="source-data-table">${visual.responsive_html}</div></div>` : ""}`;
  }

  function renderBookQuestion(question, index, session) {
    const selected = session.answers[question.id];
    const revealed = session.mode === "study" ? session.revealed.has(question.id) : session.submitted;
    const correctLetters = originalAnswers(question);
    const correct = isOriginalCorrect(question, selected);
    const source = question.original_source || {};
    const locked = revealed;
    return `
      <article class="question-card" id="book-question-${question.id}">
        <div class="question-kicker"><span>Question ${index + 1}</span><span>ID ${question.id}</span><span class="book-question-source">(${escapeHtml(source.book_short_title || source.book_title)} · ${escapeHtml(source.source_group)} · Q${escapeHtml(source.source_question_number)} · p. ${escapeHtml(source.question_printed_page)})</span></div>
        <h2>${escapeHtml(question.question)}</h2>
        ${questionVisualHtml(question)}
        <fieldset class="options" ${locked ? "disabled" : ""}><legend class="sr-only">Choose one answer for question ${index + 1}</legend>${parsedOptions(question).map((option) => {
          const isSelected = selected === option.letter;
          const isCorrectOption = correctLetters.includes(option.letter);
          const className = revealed ? (isCorrectOption ? "option-correct" : isSelected ? "option-wrong" : "option-muted") : isSelected ? "option-selected" : "";
          return `<label class="option ${className}"><input type="radio" name="book-answer-${question.id}" value="${option.letter}" data-book-answer="${question.id}" ${isSelected ? "checked" : ""}><span class="option-letter">${option.letter}</span><span class="option-text">${escapeHtml(option.text)}</span>${revealed && isCorrectOption ? '<span class="option-tag">Correct</span>' : ""}${revealed && isSelected && !isCorrectOption ? '<span class="option-tag wrong">Your answer</span>' : ""}</label>`;
        }).join("")}</fieldset>
        <div class="question-actions">
          ${session.mode === "study" && !revealed ? `<button class="primary-button" type="button" data-book-check="${question.id}" ${selected ? "" : "disabled"}>Check answer</button>` : ""}
          ${revealed ? `<div class="answer-feedback ${correct ? "feedback-correct" : "feedback-wrong"}" role="status"><strong>${correct ? "Correct" : selected ? "Not quite" : "Unanswered"}</strong><span>${correct ? "Your answer matches the original book key." : `Original book answer${correctLetters.length > 1 ? "s" : ""}: ${correctLetters.join(" or ")}.`}</span></div><button class="secondary-button" type="button" data-book-explain="${question.id}" aria-expanded="${session.expanded.has(question.id)}">${session.expanded.has(question.id) ? "Hide explanation" : "Explain"}</button>` : ""}
        </div>
        ${revealed && session.expanded.has(question.id) ? explanationHtml(question) : ""}
      </article>
    `;
  }

  function startBookTimer() {
    const restoredDeadline = bookState.timerDeadline;
    stopBookTimer();
    const session = bookState.session;
    if (!session || session.mode !== "timed" || session.submitted) return;
    bookState.timerDeadline = restoredDeadline || Date.now() + bookState.minutes * 60 * 1000;
    const tick = () => {
      const remaining = bookState.timerDeadline - Date.now();
      const timer = document.getElementById("book-live-timer");
      if (timer) {
        timer.querySelector("strong").textContent = formatClock(remaining);
        timer.classList.toggle("is-urgent", remaining <= 60 * 1000);
      }
      if (remaining <= 0) submitBookSession(true);
    };
    tick();
    bookState.timerInterval = window.setInterval(tick, 1000);
  }

  function submitBookSession(automatic) {
    const session = bookState.session;
    if (!session || session.submitted) return;
    const unanswered = session.questions.length - Object.keys(session.answers).length;
    if (!automatic && unanswered && !window.confirm(`${unanswered} unanswered question${unanswered === 1 ? "" : "s"} will count as incorrect. Submit this set?`)) return;
    if (!session.progressRecorded) {
      const outcomes = session.questions.map((question) => {
        const answer = session.answers[question.id];
        return { question, outcome: !answer ? "unanswered" : isOriginalCorrect(question, answer) ? "correct" : "incorrect" };
      });
      const result = resultFor(session);
      const score = Math.round((result.correct.length / session.questions.length) * 100);
      recordOriginalBookOutcomes(outcomes, {
        book: session.book.title,
        group: session.group.name,
        mode: session.mode,
        topics: [...new Set(session.questions.map((question) => question.category))],
        score,
        submittedAt: new Date().toISOString(),
      });
      session.progressRecorded = true;
    }
    session.submitted = true;
    stopBookTimer();
    clearSessionAutosave();
    renderBookMode();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderBookSession() {
    const session = bookState.session;
    const result = resultFor(session);
    const answered = Object.keys(session.answers).length;
    const checked = session.revealed.size;
    const score = Math.round((result.correct.length / session.questions.length) * 100);
    const showResult = session.submitted;
    const timerHtml = session.mode === "timed" && !session.submitted ? `<div id="book-live-timer" class="session-timer" role="timer"><small>Time remaining</small><strong>${formatClock((bookState.timerDeadline || Date.now() + bookState.minutes * 60000) - Date.now())}</strong></div>` : "";
    const resultLinks = (items, label, tone) => `<div class="${tone}"><strong>${label} (${items.length})</strong>${items.length ? items.map((question) => `<button type="button" data-book-jump="${question.id}">${session.questions.indexOf(question) + 1}</button>`).join("") : "<span>None</span>"}</div>`;
    const paletteStatus = (question) => {
      const selected = session.answers[question.id];
      const revealed = session.mode === "study" ? session.revealed.has(question.id) : session.submitted;
      if (!revealed) return selected ? "answered" : "";
      if (!selected) return "unanswered";
      return isOriginalCorrect(question, selected) ? "correct" : "wrong";
    };
    const paletteHtml = session.questions.map((question, index) => {
      const status = paletteStatus(question);
      return `<button type="button" class="${status}" data-book-jump="${question.id}" aria-label="Go to question ${index + 1}${status ? `, ${status}` : ""}">${index + 1}</button>`;
    }).join("");
    const submitButton = session.mode !== "study" && !session.submitted ? `<button class="primary-button full-width" type="button" data-book-submit>Submit set</button>` : "";
    return bookShell(`
      <main class="page-width inner-page session-page book-page">
        ${breadcrumb([{ label: "Home", path: "home" }, { label: "Original books", path: "books" }, { label: session.book.shortTitle, path: `book:${session.book.title}` }, { label: session.group.name, path: `group:${session.book.title}|${session.group.name}` }, { label: session.mode === "study" ? "Study mode" : session.mode === "test" ? "Test Yourself" : "Timed mode" }])}
        <div class="session-heading book-session-toolbar">
          <div><p class="eyebrow">${session.mode === "study" ? "Study mode" : session.mode === "test" ? "Test Yourself" : "Timed mode"}</p><h1>${escapeHtml(session.group.name)}</h1><p>${escapeHtml(session.book.title)} · ${session.questions.length} questions</p></div>
          <div class="session-counts"><span>${session.mode === "study" ? checked : answered} of ${session.questions.length} ${session.mode === "study" ? "checked" : "answered"}</span></div>
        </div>
        ${showResult ? `<section class="result-summary book-result" aria-live="polite"><div class="score-ring" style="--score:${score * 3.6}deg"><span><strong>${score}%</strong><small>score</small></span></div><div class="result-copy"><p class="eyebrow">Results</p><h2>${session.mode === "timed" ? "Timed set submitted" : "Test submitted"}</h2><p>${result.correct.length} correct, ${result.wrong.length} incorrect and ${result.unanswered.length} unanswered.</p><div class="book-result-links">${resultLinks(result.correct, "Correct", "correct")}${resultLinks(result.wrong, "Incorrect", "wrong")}${resultLinks(result.unanswered, "Unanswered", "unanswered")}</div></div></section>` : ""}
        <div class="session-layout">
          <aside class="question-nav" aria-label="Question navigator">
            <div class="question-nav-heading"><strong>Questions</strong><span>${session.mode === "study" ? `${checked}/${session.questions.length} checked` : session.submitted ? `${score}%` : `${answered}/${session.questions.length} answered`}</span></div>
            ${timerHtml}
            <div class="question-palette">${paletteHtml}</div>
            <div class="palette-key"><span><i class="key-answered"></i> Answered</span><span><i class="key-correct"></i> Correct</span><span><i class="key-wrong"></i> Wrong</span></div>
            ${submitButton}
          </aside>
          <section class="question-list" aria-label="Original book questions">${session.questions.map((question, index) => renderBookQuestion(question, index, session)).join("")}</section>
        </div>
        ${session.mode !== "study" && !session.submitted ? `<div class="book-submit-panel"><div><strong>Finish this ${session.mode === "timed" ? "timed set" : "test"}</strong><br><span>${session.questions.length - answered} unanswered questions will count as incorrect.</span></div><button class="primary-button" type="button" data-book-submit>Submit set</button></div>` : ""}
      </main>
    `);
  }

  function renderBookMode() {
    const parts = hashParts();
    const active = parts[0] === "books";
    let custom = document.getElementById("original-book-app");
    if (!active) {
      stopBookTimer();
      bookState.session = null;
      if (appRoot && parts[0] !== "study-topic") appRoot.hidden = false;
      custom?.remove();
      if (originalBookProgressDirty) {
        originalBookProgressDirty = false;
        window.location.reload();
      }
      return;
    }
    if (appRoot) appRoot.hidden = true;
    if (!custom) {
      custom = document.createElement("div");
      custom.id = "original-book-app";
      document.body.appendChild(custom);
    }
    custom.innerHTML = bookState.session ? renderBookSession() : renderBookBrowser(parts);
    enhanceCopyButtons(custom);
    enhanceSourceAcknowledgement(custom);
    enhanceQuestionNavigators(custom);
    enhanceResultQuestionNumbers(custom);
    if (bookState.session && bookState.session.mode === "timed" && !bookState.session.submitted && !bookState.timerInterval) startBookTimer();
  }

  document.addEventListener("click", (event) => {
    const target = event.target;
    const custom = target.closest("#original-book-app");
    if (!custom) return;
    const nav = target.closest("[data-book-nav]");
    if (nav) {
      const destination = nav.dataset.bookNav;
      setHash(destination === "home" ? [] : [destination]);
      return;
    }
    const pathButton = target.closest("[data-book-path]");
    if (pathButton) {
      const path = pathButton.dataset.bookPath;
      bookState.session = null;
      stopBookTimer();
      if (path === "home") setHash([]);
      else if (path === "books") setHash(["books"]);
      else if (path.startsWith("book:")) setHash(["books", path.slice(5)]);
      else if (path.startsWith("group:")) {
        const [book, group] = path.slice(6).split("|");
        setHash(["books", book, group]);
      }
      return;
    }
    const bookButton = target.closest("[data-select-book]");
    if (bookButton) {
      setHash(["books", bookButton.dataset.selectBook]);
      return;
    }
    const groupButton = target.closest("[data-select-group]");
    if (groupButton) {
      setHash(["books", hashParts()[1], groupButton.dataset.selectGroup]);
      return;
    }
    if (target.closest("[data-continue-book-study]")) {
      const parts = hashParts();
      const book = findBook(parts[1]);
      const group = findGroup(book, parts[2]);
      const draft = book && group ? readStudySession(studyBookKey(book.title, group.name)) : null;
      if (!draft || !putDraftIntoActiveAutosave(draft)) return;
      restoreBookDraft(draft);
      return;
    }
    if (target.closest("[data-start-book-session]")) {
      const parts = hashParts();
      const book = findBook(parts[1]);
      const group = findGroup(book, parts[2]);
      if (!book || !group) return;
      clearSessionAutosave();
      resetSessionViewState();
      if (bookState.mode === "study") deleteStudySession(studyBookKey(book.title, group.name));
      bookState.session = { book, group, questions: [...group.questions], mode: bookState.mode, answers: {}, revealed: new Set(), expanded: new Set(), recorded: new Set(), progressRecorded: false, submitted: false };
      renderBookMode();
      window.setTimeout(() => saveCurrentSessionDraft("start-study"), 0);
      forceFreshSessionTopAfterRender("book");
      return;
    }
    const check = target.closest("[data-book-check]");
    if (check) {
      const id = Number(check.dataset.bookCheck);
      const session = bookState.session;
      if (!session || !session.answers[id]) return;
      const question = questionById.get(id);
      if (!question) return;
      const selected = session.answers[id];
      const correctLetters = originalAnswers(question);
      const correct = isOriginalCorrect(question, selected);

      if (!session.recorded.has(id)) {
        recordOriginalBookOutcomes([{ question, outcome: correct ? "correct" : "incorrect" }], null);
        session.recorded.add(id);
      }
      session.revealed.add(id);

      // v11.8: reveal this question in place. Do not rebuild the entire
      // Original Book session; that full rerender caused mobile jump/jitter.
      const card = document.getElementById(`book-question-${id}`);
      if (card) {
        const fieldset = card.querySelector(".options");
        if (fieldset) fieldset.disabled = true;
        card.querySelectorAll(".option").forEach((label) => {
          const input = label.querySelector('input[type="radio"]');
          const letter = input?.value;
          label.classList.remove("option-selected", "option-correct", "option-wrong", "option-muted");
          label.querySelectorAll(".option-tag").forEach((tag) => tag.remove());
          if (correctLetters.includes(letter)) label.classList.add("option-correct");
          else if (letter === selected) label.classList.add("option-wrong");
          else label.classList.add("option-muted");
          if (correctLetters.includes(letter)) label.insertAdjacentHTML("beforeend", '<span class="option-tag">Correct</span>');
          else if (letter === selected) label.insertAdjacentHTML("beforeend", '<span class="option-tag wrong">Your answer</span>');
        });

        const actions = card.querySelector(".question-actions");
        if (actions) {
          actions.innerHTML = `<div class="answer-feedback ${correct ? "feedback-correct" : "feedback-wrong"}" role="status"><strong>${correct ? "Correct" : selected ? "Not quite" : "Unanswered"}</strong><span>${correct ? "Your answer matches the original book key." : `Original book answer${correctLetters.length > 1 ? "s" : ""}: ${correctLetters.join(" or ")}.`}</span></div><button class="secondary-button" type="button" data-book-explain="${id}" aria-expanded="false">Explain</button>`;
        }
      }

      const paletteButton = document.querySelector(`#original-book-app [data-book-jump="${id}"]`);
      if (paletteButton) {
        paletteButton.classList.remove("answered", "correct", "wrong", "unanswered");
        paletteButton.classList.add(correct ? "correct" : "wrong");
      }
      const checked = session.revealed.size;
      const sessionCount = document.querySelector("#original-book-app .session-counts span");
      if (sessionCount) sessionCount.textContent = `${checked} of ${session.questions.length} checked`;
      const navCount = document.querySelector("#original-book-app .question-nav-heading span");
      if (navCount) navCount.textContent = `${checked}/${session.questions.length} checked`;
      scheduleSessionAutosave("book-check");
      return;
    }
    const explain = target.closest("[data-book-explain]");
    if (explain) {
      const id = Number(explain.dataset.bookExplain);
      const session = bookState.session;
      const question = questionById.get(id);
      if (!session || !question) return;
      const card = document.getElementById(`book-question-${id}`);
      if (!card) return;
      const existing = card.querySelector(`[data-book-explanation-for="${id}"]`);
      const opening = !session.expanded.has(id);

      if (opening) {
        session.expanded.add(id);
        explain.setAttribute("aria-expanded", "true");
        explain.textContent = "Hide explanation";
        if (!existing) card.insertAdjacentHTML("beforeend", explanationHtml(question));
      } else {
        session.expanded.delete(id);
        explain.setAttribute("aria-expanded", "false");
        explain.textContent = "Explain";
        existing?.remove();
      }
      scheduleSessionAutosave("book-explain");
      return;
    }
    if (target.closest("[data-book-submit]")) {
      submitBookSession(false);
      return;
    }
    const jump = target.closest("[data-book-jump]");
    if (jump) document.getElementById(`book-question-${jump.dataset.bookJump}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  document.addEventListener("change", (event) => {
    if (!event.target.closest("#original-book-app")) return;
    if (event.target.matches('input[name="book-mode"]')) {
      bookState.mode = event.target.value;
      renderBookMode();
      return;
    }
    if (event.target.id === "book-timer-minutes") {
      bookState.minutes = Number(event.target.value);
      return;
    }
    if (event.target.matches("[data-book-answer]")) {
      const input = event.target;
      const id = Number(input.dataset.bookAnswer);
      const session = bookState.session;
      if (!session || session.submitted) return;
      session.answers[id] = input.value;

      // v11.7: update only this question in place. Re-rendering the complete
      // Original Book session on every radio tap caused visible mobile jitter.
      const card = input.closest(".question-card");
      if (card) {
        card.querySelectorAll(".option").forEach((label) => label.classList.remove("option-selected"));
        input.closest(".option")?.classList.add("option-selected");
        const checkButton = card.querySelector("[data-book-check]");
        if (checkButton) checkButton.disabled = false;
      }

      const paletteButton = document.querySelector(`#original-book-app [data-book-jump="${id}"]`);
      if (paletteButton && (session.mode !== "study" || !session.revealed.has(id))) {
        paletteButton.classList.remove("correct", "wrong", "unanswered");
        paletteButton.classList.add("answered");
      }

      const answered = Object.keys(session.answers).length;
      const checked = session.revealed.size;
      const sessionCount = document.querySelector("#original-book-app .session-counts span");
      if (sessionCount) sessionCount.textContent = session.mode === "study" ? `${checked} of ${session.questions.length} checked` : `${answered} of ${session.questions.length} answered`;
      const navCount = document.querySelector("#original-book-app .question-nav-heading span");
      if (navCount) navCount.textContent = session.mode === "study" ? `${checked}/${session.questions.length} checked` : `${answered}/${session.questions.length} answered`;
      const remainingText = document.querySelector("#original-book-app .book-submit-panel span");
      if (remainingText && session.mode !== "study") remainingText.textContent = `${session.questions.length - answered} unanswered questions will count as incorrect.`;
    }
  });

  let autosaveTimer = null;
  let autosaveRestoring = false;
  let restoredSessionId = null;
  let restoredMockSession = null;
  let restoredMockTimerInterval = null;
  let restoredMockProgressDirty = false;

  function readSessionAutosave() {
    try {
      const parsed = JSON.parse(localStorage.getItem(sessionAutosaveStorageKey) || "null");
      return parsed && parsed.version === 1 && parsed.sessionId && Array.isArray(parsed.route) && Array.isArray(parsed.questionIds) && ["book", "mock", "revision", "exam"].includes(parsed.kind) ? parsed : null;
    } catch {
      return null;
    }
  }

  function clearSessionAutosave() {
    localStorage.removeItem(sessionAutosaveStorageKey);
    restoredSessionId = null;
    document.querySelector(".autosave-resume-card")?.remove();
    document.querySelectorAll(".autosave-indicator").forEach((indicator) => indicator.remove());
  }

  function routesMatch(left, right) {
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length && left.every((part, index) => String(part) === String(right[index]));
  }

  function currentVisibleQuestionId(root = document) {
    const cards = [...root.querySelectorAll(root.matches?.(".session-page") ? ".question-list .question-card" : ".session-page .question-list .question-card")];
    if (!cards.length) return null;
    const headerBottom = (document.querySelector(".site-header")?.getBoundingClientRect().bottom || 0) + 16;
    const active = cards.find((card) => card.getBoundingClientRect().bottom > headerBottom) || cards[cards.length - 1];
    return Number((active.id || "").match(/(?:book-)?question-(\d+)$/)?.[1]) || null;
  }

  function selectedAnswersFromCards(root = document) {
    const answers = {};
    root.querySelectorAll(".session-page .question-card").forEach((card) => {
      const id = Number((card.id || "").match(/(?:book-)?question-(\d+)$/)?.[1]);
      const selected = card.querySelector('input[type="radio"]:checked');
      if (id && selected) answers[id] = selected.value;
    });
    return answers;
  }

  function sessionTitle(draft) {
    if (!draft) return "Saved session";
    if (draft.kind === "book") return `${draft.bookShortTitle || draft.bookTitle} · ${draft.groupName}`;
    if (draft.kind === "mock") return `Mock exam · ${draft.questionIds.length} questions`;
    const topic = draft.route?.[1] ? prettyTopic(draft.route[1]) : "Topic session";
    const set = draft.route?.[2] ? ` · Set ${draft.route[2]}` : "";
    const mode = draft.kind === "revision" ? "Study mode" : draft.timer?.type === "topic" ? "Timed mode" : "Test Yourself";
    return `${topic}${set} · ${mode}`;
  }

  function savedTimeLabel(savedAt) {
    const elapsed = Math.max(0, Date.now() - Number(savedAt || 0));
    if (elapsed < 60000) return "saved just now";
    if (elapsed < 3600000) return `saved ${Math.floor(elapsed / 60000)} min ago`;
    if (elapsed < 86400000) return `saved ${Math.floor(elapsed / 3600000)} hr ago`;
    return `saved ${Math.floor(elapsed / 86400000)} day${elapsed < 172800000 ? "" : "s"} ago`;
  }

  function makeSessionId(identity, existing) {
    if (existing?.identity === identity && existing.sessionId) return existing.sessionId;
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function captureBookDraft() {
    const session = bookState.session;
    if (!session || session.submitted || !document.getElementById("original-book-app")) return null;
    const questionIds = session.questions.map((question) => Number(question.id));
    return {
      kind: "book",
      route: ["books", session.book.title, session.group.name],
      identity: `book|${session.book.title}|${session.group.name}|${session.mode}`,
      bookTitle: session.book.title,
      bookShortTitle: session.book.shortTitle,
      groupName: session.group.name,
      mode: session.mode,
      minutes: bookState.minutes,
      deadline: session.mode === "timed" ? bookState.timerDeadline : null,
      questionIds,
      answers: { ...session.answers },
      revealedIds: [...session.revealed],
      expandedIds: [...session.expanded],
      recordedIds: [...session.recorded],
      progressRecorded: Boolean(session.progressRecorded),
      viewMode: currentViewModeForDraft(document.getElementById("original-book-app")),
      currentQuestionId: currentQuestionIdForDraft(document.getElementById("original-book-app")),
    };
  }

  function captureRestoredMockDraft() {
    const session = restoredMockSession;
    if (!session || session.submitted || !document.getElementById("autosaved-session-app")) return null;
    const questionIds = session.questions.map((question) => Number(question.id));
    return {
      kind: "mock",
      route: ["mock"],
      identity: `mock|${questionIds.join(",")}`,
      questionIds,
      answers: { ...session.answers },
      expandedIds: [...session.expanded],
      timerEnabled: Boolean(session.timerEnabled),
      minutes: session.minutes,
      deadline: session.deadline,
      viewMode: currentViewModeForDraft(document.getElementById("autosaved-session-app")),
      currentQuestionId: currentQuestionIdForDraft(document.getElementById("autosaved-session-app")),
    };
  }

  function captureCoreDraft() {
    const route = hashParts();
    const kind = route[0];
    if (!["revision", "exam", "mock"].includes(kind) || appRoot?.hidden) return null;
    const sessionPage = appRoot?.querySelector(".session-page");
    const cards = sessionPage ? [...sessionPage.querySelectorAll(".question-list .question-card")] : [];
    if (!cards.length) return null;
    if (sessionPage.querySelector(".result-summary")) return { completed: true, route };
    const questionIds = cards.map((card) => Number((card.id || "").match(/question-(\d+)$/)?.[1])).filter(Boolean);
    const revealedIds = cards.filter((card) => card.querySelector("fieldset:disabled, .answer-feedback")).map((card) => Number((card.id || "").match(/question-(\d+)$/)?.[1])).filter(Boolean);
    const expandedIds = cards.filter((card) => card.querySelector('[aria-expanded="true"], .explanation-panel')).map((card) => Number((card.id || "").match(/question-(\d+)$/)?.[1])).filter(Boolean);
    const timer = kind === "mock" && mockTimerEnabled
      ? { type: "mock", enabled: true, minutes: mockTimerMinutes, deadline: mockTimerDeadline }
      : topicState.timedSession && kind === "exam" && route[1] === topicState.timedSession.topic && Number(route[2]) === topicState.timedSession.set
        ? { type: "topic", enabled: true, minutes: topicState.timedSession.minutes, deadline: topicState.timedSession.deadline }
        : null;
    return {
      kind,
      route,
      identity: `${kind}|${route.join("|")}|${questionIds.join(",")}`,
      questionIds,
      answers: selectedAnswersFromCards(sessionPage),
      revealedIds,
      expandedIds,
      timer,
      viewMode: currentViewModeForDraft(sessionPage),
      currentQuestionId: currentQuestionIdForDraft(sessionPage),
    };
  }

  function captureCurrentSessionDraft() {
    return captureRestoredMockDraft() || captureBookDraft() || captureCoreDraft();
  }

  function updateAutosaveIndicator(savedAt = Date.now()) {
    const sessionPage = document.querySelector("#autosaved-session-app .session-page, #original-book-app .session-page, #study-topic-app .session-page, #app:not([hidden]) .session-page");
    if (!sessionPage) return;
    const heading = sessionPage.querySelector(".session-heading");
    const navigatorHeading = sessionPage.querySelector(".question-nav-heading");
    const host = heading || navigatorHeading;
    if (!host) return;
    let indicator = host.querySelector(".autosave-indicator");
    if (!indicator) {
      indicator = document.createElement("span");
      indicator.className = "autosave-indicator";
      indicator.setAttribute("role", "status");
      indicator.setAttribute("aria-live", "polite");
      host.appendChild(indicator);
    }
    indicator.innerHTML = `<span aria-hidden="true">✓</span> Autosaved`;
    indicator.title = new Date(savedAt).toLocaleString();
  }

  function saveCurrentSessionDraft(reason = "change") {
    if (autosaveRestoring) return null;
    const partial = captureCurrentSessionDraft();
    if (!partial) return null;
    const existing = readSessionAutosave();
    if (partial.completed) {
      if (existing && routesMatch(existing.route, partial.route)) clearSessionAutosave();
      return null;
    }
    const savedAt = Date.now();
    const draft = {
      version: 1,
      sessionId: makeSessionId(partial.identity, existing),
      savedAt,
      reason,
      ...partial,
    };
    try {
      localStorage.setItem(sessionAutosaveStorageKey, JSON.stringify(draft));
      writeStudySession(draft);
      updateAutosaveIndicator(savedAt);
      return draft;
    } catch {
      return null;
    }
  }

  function scheduleSessionAutosave(reason = "change") {
    if (autosaveRestoring) return;
    if (autosaveTimer) window.clearTimeout(autosaveTimer);
    autosaveTimer = window.setTimeout(() => {
      autosaveTimer = null;
      saveCurrentSessionDraft(reason);
    }, 120);
  }

  function scrollToRestoredQuestion(id, prefix = "question") {
    if (!id) return;
    window.setTimeout(() => {
      const target = document.getElementById(`${prefix}-${id}`);
      if (!target) return;
      const headerHeight = Math.ceil(document.querySelector(".site-header")?.getBoundingClientRect().height || 0);
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerHeight - 12);
      window.scrollTo(0, top);
    }, 80);
  }

  function restoreCoreDraft(draft) {
    const sessionPage = appRoot?.querySelector(".session-page");
    if (!sessionPage || appRoot.hidden || sessionPage.querySelector(".result-summary")) return false;
    const cards = [...sessionPage.querySelectorAll(".question-list .question-card")];
    const currentIds = cards.map((card) => Number((card.id || "").match(/question-(\d+)$/)?.[1])).filter(Boolean);
    if (!currentIds.length || currentIds.join(",") !== draft.questionIds.join(",")) return false;
    if (draft.timer?.type === "topic") {
      topicState.timedSession = {
        topic: draft.route[1],
        set: Number(draft.route[2]),
        minutes: Number(draft.timer.minutes) || 60,
        deadline: Number(draft.timer.deadline) || null,
        completed: false,
      };
    } else if (draft.timer?.type === "mock") {
      mockTimerEnabled = true;
      mockTimerMinutes = Number(draft.timer.minutes) || 60;
      mockTimerDeadline = Number(draft.timer.deadline) || null;
    }

    // Study mode needs a phased restore because the selected answer and the
    // checked/revealed state live in separate React state variables. Restoring
    // by clicking the existing controls keeps React's internal state coherent.
    // The global guard prevents those synthetic restore clicks from recording
    // a second study attempt or changing Last Session progress.
    autosaveRestoring = true;
    window.__finalSbasAutosaveRestoring = true;
    const answerEntries = Object.entries(draft.answers || {});
    const revealedIds = draft.kind === "revision" ? [...new Set((draft.revealedIds || []).map(Number).filter(Boolean))] : [];
    const expandedIds = [...new Set((draft.expandedIds || []).map(Number).filter(Boolean))];

    const finishRestore = () => {
      window.__finalSbasAutosaveRestoring = false;
      autosaveRestoring = false;
      restoredSessionId = draft.sessionId;
      startMockTimerIfNeeded(appRoot);
      startTopicTimerIfNeeded(appRoot);
      restoreQuestionViewFromDraft(draft);
      updateAutosaveIndicator(draft.savedAt);
      if (draft.viewMode !== "one") scrollToRestoredQuestion(draft.currentQuestionId);
    };

    let answerIndex = 0;
    const restoreAnswers = () => {
      if (answerIndex >= answerEntries.length) {
        window.setTimeout(restoreRevealed, 0);
        return;
      }
      const [id, answer] = answerEntries[answerIndex++];
      const card = document.getElementById(`question-${id}`);
      const input = card ? [...card.querySelectorAll('input[type="radio"]')].find((candidate) => candidate.value === answer) : null;
      if (input && !input.checked && !input.disabled) input.click();
      window.setTimeout(restoreAnswers, 0);
    };

    let revealedIndex = 0;
    const restoreRevealed = () => {
      if (revealedIndex >= revealedIds.length) {
        window.setTimeout(restoreExpanded, 0);
        return;
      }
      const id = revealedIds[revealedIndex++];
      const card = document.getElementById(`question-${id}`);
      if (card && !card.querySelector(".answer-feedback")) {
        const checkButton = [...card.querySelectorAll("button")].find((button) => /^Check answer$/i.test(button.textContent.trim()));
        if (checkButton && !checkButton.disabled) checkButton.click();
      }
      window.setTimeout(restoreRevealed, 0);
    };

    let expandedIndex = 0;
    const restoreExpanded = () => {
      if (expandedIndex >= expandedIds.length) {
        window.setTimeout(finishRestore, 0);
        return;
      }
      const id = expandedIds[expandedIndex++];
      const card = document.getElementById(`question-${id}`);
      if (card && !card.querySelector(".explanation-panel")) {
        const explainButton = [...card.querySelectorAll('button[aria-expanded]')].find((button) => /Explain/i.test(button.textContent));
        if (explainButton && explainButton.getAttribute("aria-expanded") !== "true") explainButton.click();
      }
      window.setTimeout(restoreExpanded, 0);
    };

    restoreAnswers();
    return true;
  }

  function restoreBookDraft(draft) {
    const book = findBook(draft.bookTitle);
    const group = findGroup(book, draft.groupName);
    if (!book || !group) return false;
    bookState.mode = ["study", "test", "timed"].includes(draft.mode) ? draft.mode : "study";
    bookState.minutes = Number(draft.minutes) || 60;
    bookState.timerDeadline = Number(draft.deadline) || null;
    bookState.session = {
      book,
      group,
      questions: [...group.questions],
      mode: bookState.mode,
      answers: { ...(draft.answers || {}) },
      revealed: new Set(draft.revealedIds || []),
      expanded: new Set(draft.expandedIds || []),
      recorded: new Set(draft.recordedIds || []),
      progressRecorded: Boolean(draft.progressRecorded),
      submitted: false,
    };
    autosaveRestoring = true;
    renderBookMode();
    autosaveRestoring = false;
    restoredSessionId = draft.sessionId;
    restoreQuestionViewFromDraft(draft);
    updateAutosaveIndicator(draft.savedAt);
    if (draft.viewMode !== "one") scrollToRestoredQuestion(draft.currentQuestionId, "book-question");
    return true;
  }

  function bankAnswerLetters(question) {
    if (Array.isArray(question.reviewed_answer_candidates) && question.reviewed_answer_candidates.length) return question.reviewed_answer_candidates;
    return String(question.reviewed_answer || question.answer || "").split(/\s*(?:,|\/|\bor\b)\s*/i).filter(Boolean);
  }

  function isBankCorrect(question, answer) {
    return Boolean(answer && bankAnswerLetters(question).includes(answer));
  }

  function restoredMockResult(session) {
    const result = { correct: [], wrong: [], unanswered: [] };
    session.questions.forEach((question) => {
      const answer = session.answers[question.id];
      if (!answer) result.unanswered.push(question);
      else if (isBankCorrect(question, answer)) result.correct.push(question);
      else result.wrong.push(question);
    });
    return result;
  }

  function renderRestoredMockQuestion(question, index, session, flaggedIds) {
    const selected = session.answers[question.id];
    const revealed = session.submitted;
    const correctLetters = bankAnswerLetters(question);
    const source = question.original_source || {};
    return `
      <article class="question-card" id="question-${question.id}">
        <div class="question-kicker"><span>Question ${index + 1}</span><span>ID ${question.id}</span><span class="book-question-source">(${escapeHtml(source.book_short_title || source.book_title || "Source not recorded")} · ${escapeHtml(source.source_group || "Set not recorded")} · Q${escapeHtml(source.source_question_number || "—")} · p. ${escapeHtml(source.question_printed_page || source.question_pdf_page || "—")})</span></div>
        <h2>${escapeHtml(question.question)}</h2>
        ${questionVisualHtml(question)}
        <fieldset class="options" ${revealed ? "disabled" : ""}><legend class="sr-only">Choose one answer for question ${index + 1}</legend>${parsedOptions(question).map((option) => {
          const isSelected = selected === option.letter;
          const isCorrectOption = correctLetters.includes(option.letter);
          const className = revealed ? (isCorrectOption ? "option-correct" : isSelected ? "option-wrong" : "option-muted") : isSelected ? "option-selected" : "";
          return `<label class="option ${className}"><input type="radio" name="autosave-mock-answer-${question.id}" value="${option.letter}" data-autosave-mock-answer="${question.id}" ${isSelected ? "checked" : ""}><span class="option-letter">${option.letter}</span><span class="option-text">${escapeHtml(option.text)}</span>${revealed && isCorrectOption ? '<span class="option-tag">Correct</span>' : ""}${revealed && isSelected && !isCorrectOption ? '<span class="option-tag wrong">Your answer</span>' : ""}</label>`;
        }).join("")}</fieldset>
        <div class="question-actions">
          <button class="flag-question" type="button" data-autosave-mock-flag="${question.id}">${flaggedIds.has(Number(question.id)) ? "Flagged ✓" : "Flag this question"}</button>
          ${revealed ? `<div class="answer-feedback ${isBankCorrect(question, selected) ? "feedback-correct" : "feedback-wrong"}" role="status"><strong>${isBankCorrect(question, selected) ? "Correct" : selected ? "Not quite" : "Unanswered"}</strong><span>Answer: ${correctLetters.join(" or ")}.</span></div><button class="secondary-button" type="button" data-autosave-mock-explain="${question.id}" aria-expanded="${session.expanded.has(question.id)}">${session.expanded.has(question.id) ? "Hide explanation" : "Explain"}</button>` : ""}
        </div>
        ${revealed && session.expanded.has(question.id) ? explanationHtml(question) : ""}
      </article>
    `;
  }

  function recordRestoredMockProgress(session) {
    if (session.progressRecorded) return;
    const core = readProgressData();
    const questionStats = { ...(core.questionStats || {}) };
    const result = restoredMockResult(session);
    session.questions.forEach((question) => {
      const answer = session.answers[question.id];
      const outcome = !answer ? "unanswered" : isBankCorrect(question, answer) ? "correct" : "incorrect";
      const id = String(question.id);
      const previous = questionStats[id] || { attempts: 0, correct: 0, incorrect: 0, unanswered: 0, needsReview: false, topic: question.category };
      const mode = previous.byMode?.mock || { attempts: 0, correct: 0, answered: 0 };
      questionStats[id] = {
        ...previous,
        attempts: (Number(previous.attempts) || 0) + 1,
        correct: (Number(previous.correct) || 0) + (outcome === "correct" ? 1 : 0),
        incorrect: (Number(previous.incorrect) || 0) + (outcome === "incorrect" ? 1 : 0),
        unanswered: (Number(previous.unanswered) || 0) + (outcome === "unanswered" ? 1 : 0),
        needsReview: outcome !== "correct",
        lastOutcome: outcome,
        topic: question.category,
        byMode: {
          ...(previous.byMode || {}),
          mock: {
            attempts: (Number(mode.attempts) || 0) + 1,
            correct: (Number(mode.correct) || 0) + (outcome === "correct" ? 1 : 0),
            answered: (Number(mode.answered) || 0) + (outcome === "unanswered" ? 0 : 1),
          },
        },
      };
    });
    const score = Math.round((result.correct.length / session.questions.length) * 100);
    core.questionStats = questionStats;
    core.modeStats = rebuildCoreModeStats(questionStats);
    core.mock = {
      ...(core.mock || {}),
      attempts: (Number(core.mock?.attempts) || 0) + 1,
      bestScore: Math.max(Number(core.mock?.bestScore) || 0, score),
      seenIds: [...new Set([...(core.mock?.seenIds || []), ...session.questions.map((question) => question.id)])],
    };
    core.mockHistory = [...(core.mockHistory || []), { score, submittedAt: new Date().toISOString() }];
    localStorage.setItem(progressStorageKey, JSON.stringify(core));
    session.progressRecorded = true;
    restoredMockProgressDirty = true;
  }

  function stopRestoredMockTimer() {
    if (restoredMockTimerInterval) window.clearInterval(restoredMockTimerInterval);
    restoredMockTimerInterval = null;
  }

  function submitRestoredMock(automatic = false) {
    const session = restoredMockSession;
    if (!session || session.submitted) return;
    const unanswered = session.questions.length - Object.keys(session.answers).length;
    if (!automatic && unanswered && !window.confirm(`${unanswered} unanswered question${unanswered === 1 ? "" : "s"} will count as incorrect. Submit this mock?`)) return;
    recordRestoredMockProgress(session);
    session.submitted = true;
    stopRestoredMockTimer();
    clearSessionAutosave();
    renderRestoredMockSession();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startRestoredMockTimer() {
    stopRestoredMockTimer();
    const session = restoredMockSession;
    if (!session?.timerEnabled || session.submitted) return;
    if (!session.deadline) session.deadline = Date.now() + session.minutes * 60000;
    const tick = () => {
      const remaining = session.deadline - Date.now();
      const timer = document.getElementById("autosaved-mock-timer");
      if (timer) {
        timer.querySelector("strong").textContent = formatClock(remaining);
        timer.classList.toggle("is-urgent", remaining <= 60000);
      }
      if (remaining <= 0) submitRestoredMock(true);
    };
    tick();
    restoredMockTimerInterval = window.setInterval(tick, 1000);
  }

  function autosaveShell(content) {
    return `
      <div class="site-shell">
        <header class="site-header"><div class="header-inner"><button class="brand" type="button" data-autosave-nav="home" aria-label="Final SBAs home"><span class="brand-mark">F</span><span><strong>Final SBAs</strong><small>${questions.length.toLocaleString()} questions</small></span></button><nav class="main-nav" aria-label="Study modes"><button data-autosave-nav="study-topic">Study by Topic</button><button data-autosave-nav="mock">Mock exam</button><button data-autosave-nav="books">Original books</button></nav></div></header>
        ${content}
        <footer class="site-footer"><div class="page-width footer-inner"><div><strong>Final SBAs</strong><span>Focused practice for the Final FRCA.</span></div><p>“And if all the trees on earth were pens and the ocean [were ink], replenished hereafter by seven more oceans, the words of Allah would not be exhausted. Indeed, Allah is Exalted in Might and Wise.” (Al-Quran 31:27)</p></div></footer>
      </div>
    `;
  }

  function renderRestoredMockSession() {
    const session = restoredMockSession;
    if (!session) return;
    let custom = document.getElementById("autosaved-session-app");
    if (!custom) {
      custom = document.createElement("div");
      custom.id = "autosaved-session-app";
      document.body.appendChild(custom);
    }
    if (appRoot) appRoot.hidden = true;
    const result = restoredMockResult(session);
    const score = Math.round((result.correct.length / session.questions.length) * 100);
    const answered = Object.keys(session.answers).length;
    const flaggedIds = new Set((readProgressData().flaggedIds || []).map(Number));
    const resultLinks = (items, label, tone) => `<div class="result-group ${tone}"><strong>${label} (${items.length})</strong><div>${items.length ? items.map((question) => `<button type="button" data-autosave-mock-jump="${question.id}" data-session-question-id="${question.id}">${session.questions.indexOf(question) + 1}</button>`).join("") : "<span>None</span>"}</div></div>`;
    const palette = session.questions.map((question, index) => {
      const answer = session.answers[question.id];
      const state = !session.submitted ? (answer ? "answered" : "") : !answer ? "unanswered" : isBankCorrect(question, answer) ? "correct" : "wrong";
      return `<button type="button" class="${state}" data-autosave-mock-jump="${question.id}" aria-label="Go to question ${index + 1}${state ? `, ${state}` : ""}">${index + 1}</button>`;
    }).join("");
    custom.innerHTML = autosaveShell(`
      <main class="page-width inner-page session-page">
        <nav class="breadcrumbs" aria-label="Breadcrumb"><ol><li><button type="button" data-autosave-nav="home">Home</button></li><li><button type="button" data-autosave-nav="mock-builder">Mock Exam</button></li><li><span aria-current="page">Restored paper</span></li></ol></nav>
        <div class="autosave-restored-note"><span><strong>Restored from autosave.</strong> The same questions, answers${session.timerEnabled ? ", and remaining time" : ""} have been recovered.</span><span>${savedTimeLabel(session.savedAt)}</span></div>
        <div class="session-heading"><div><p class="eyebrow">Mock Exam</p><h1>Mixed paper</h1><p>${session.questions.length} questions · restored session</p></div><div class="session-count"><strong>${answered}</strong><span>of ${session.questions.length} answered</span></div></div>
        ${session.submitted ? `<section class="result-summary" aria-live="polite"><div class="score-ring" style="--score:${score * 3.6}deg"><span><strong>${score}%</strong><small>score</small></span></div><div class="result-copy"><p class="eyebrow">Results</p><h2>${session.timerEnabled ? "Timed mock submitted" : "Mock exam submitted"}</h2><p>${result.correct.length} correct, ${result.wrong.length} incorrect and ${result.unanswered.length} unanswered.</p><div class="result-groups">${resultLinks(result.correct, "Correct", "correct")}${resultLinks(result.wrong, "Incorrect", "wrong")}${resultLinks(result.unanswered, "Unanswered", "unanswered")}</div></div></section>` : ""}
        <div class="session-layout"><aside class="question-nav"><div class="question-nav-heading"><strong>Questions</strong><span>${session.submitted ? `${score}%` : `${answered}/${session.questions.length}`}</span></div>${session.timerEnabled && !session.submitted ? `<div id="autosaved-mock-timer" class="session-timer" role="timer"><small>Time remaining</small><strong>${formatClock(session.deadline - Date.now())}</strong></div>` : ""}<div class="question-palette">${palette}</div>${!session.submitted ? '<button class="primary-button full-width" type="button" data-autosave-mock-submit>Submit mock</button>' : '<button class="secondary-button full-width" type="button" data-autosave-mock-new>Build another mock</button>'}</aside><section class="question-list">${session.questions.map((question, index) => renderRestoredMockQuestion(question, index, session, flaggedIds)).join("")}</section></div>
        ${!session.submitted ? `<div class="submit-panel"><div><strong>Finish this mock</strong><span>${session.questions.length - answered} unanswered questions will count as incorrect.</span></div><button class="primary-button" type="button" data-autosave-mock-submit>Submit mock</button></div>` : ""}
      </main>
    `);
    enhanceCopyButtons(custom);
    enhanceSourceAcknowledgement(custom);
    enhanceQuestionNavigators(custom);
    startRestoredMockTimer();
    if (!session.submitted) updateAutosaveIndicator(session.savedAt);
  }

  function restoreMockDraft(draft) {
    const restoredQuestions = draft.questionIds.map((id) => questionById.get(Number(id))).filter(Boolean);
    if (!restoredQuestions.length || restoredQuestions.length !== draft.questionIds.length) return false;
    stopMockTimer();
    restoredMockSession = {
      questions: restoredQuestions,
      answers: { ...(draft.answers || {}) },
      expanded: new Set(draft.expandedIds || []),
      timerEnabled: Boolean(draft.timer?.enabled || draft.timerEnabled),
      minutes: Number(draft.timer?.minutes || draft.minutes) || 60,
      deadline: Number(draft.timer?.deadline || draft.deadline) || null,
      submitted: false,
      progressRecorded: false,
      savedAt: draft.savedAt,
    };
    restoredSessionId = draft.sessionId;
    renderRestoredMockSession();
    restoreQuestionViewFromDraft(draft);
    if (draft.viewMode !== "one") scrollToRestoredQuestion(draft.currentQuestionId);
    return true;
  }

  function restoreSessionDraft() {
    const draft = readSessionAutosave();
    const route = hashParts();
    if (!draft || !routesMatch(draft.route, route) || restoredSessionId === draft.sessionId) return false;
    if (draft.kind === "book") return restoreBookDraft(draft);
    if (draft.kind === "mock") {
      if (restoreCoreDraft(draft)) return true;
      return restoreMockDraft(draft);
    }
    return restoreCoreDraft(draft);
  }

  function enhanceAutosaveResume(root) {
    if (!root || hashParts().length || appRoot?.hidden) return;
    const draft = readSessionAutosave();
    const existing = root.querySelector(".autosave-resume-card");
    if (!draft) {
      existing?.remove();
      return;
    }
    const modeGrid = root.querySelector(".mode-grid");
    if (!modeGrid) return;
    const card = existing || document.createElement("section");
    card.className = "autosave-resume-card";
    const signature = `${draft.sessionId}:${draft.savedAt}`;
    if (card.dataset.signature !== signature) {
      card.dataset.signature = signature;
      card.innerHTML = `<div class="autosave-resume-copy"><small>Autosaved session</small><strong>${escapeHtml(sessionTitle(draft))}</strong><span>${savedTimeLabel(draft.savedAt)} · answers and position are stored on this device</span></div><div class="autosave-resume-actions"><button class="primary-button" type="button" data-resume-autosave>Resume session</button><button class="secondary-button" type="button" data-discard-autosave>Discard</button></div>`;
    }
    if (!existing) modeGrid.before(card);
  }

  function teardownRestoredMockIfInactive() {
    if (hashParts()[0] === "mock" && restoredMockSession) return;
    stopRestoredMockTimer();
    restoredMockSession = null;
    document.getElementById("autosaved-session-app")?.remove();
    if (appRoot && hashParts()[0] !== "books" && hashParts()[0] !== "study-topic") appRoot.hidden = false;
    if (restoredMockProgressDirty) {
      restoredMockProgressDirty = false;
      window.location.reload();
    }
  }

  document.addEventListener("click", (event) => {
    const target = event.target;
    const resume = target.closest("[data-resume-autosave]");
    if (resume) {
      const draft = readSessionAutosave();
      if (draft) setHash(draft.route);
      return;
    }
    if (target.closest("[data-discard-autosave]")) {
      if (window.confirm("Discard the saved unfinished session? Completed progress and scores will not be affected.")) clearSessionAutosave();
      return;
    }
    if (!target.closest("#autosaved-session-app")) return;
    const nav = target.closest("[data-autosave-nav]");
    if (nav) {
      saveCurrentSessionDraft("navigation");
      const destination = nav.dataset.autosaveNav;
      if (destination === "mock-builder") {
        clearSessionAutosave();
        restoredMockSession = null;
        location.hash = "#/mock";
        window.location.reload();
      } else {
        setHash(destination === "home" ? [] : [destination]);
      }
      return;
    }
    const jump = target.closest("[data-autosave-mock-jump]");
    if (jump) {
      document.getElementById(`question-${jump.dataset.autosaveMockJump}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const explain = target.closest("[data-autosave-mock-explain]");
    if (explain) {
      const id = Number(explain.dataset.autosaveMockExplain);
      if (restoredMockSession.expanded.has(id)) restoredMockSession.expanded.delete(id);
      else restoredMockSession.expanded.add(id);
      const top = window.scrollY;
      renderRestoredMockSession();
      window.scrollTo(0, top);
      return;
    }
    if (target.closest("[data-autosave-mock-submit]")) {
      submitRestoredMock(false);
      return;
    }
    if (target.closest("[data-autosave-mock-new]")) {
      clearSessionAutosave();
      restoredMockSession = null;
      location.hash = "#/mock";
      window.location.reload();
      return;
    }
    const flag = target.closest("[data-autosave-mock-flag]");
    if (flag) {
      const id = Number(flag.dataset.autosaveMockFlag);
      const core = readProgressData();
      const flags = new Set((core.flaggedIds || []).map(Number));
      if (flags.has(id)) flags.delete(id); else flags.add(id);
      core.flaggedIds = [...flags];
      localStorage.setItem(progressStorageKey, JSON.stringify(core));
      flag.textContent = flags.has(id) ? "Flagged ✓" : "Flag this question";
    }
  });

  document.addEventListener("change", (event) => {
    const answer = event.target.closest("[data-autosave-mock-answer]");
    if (!answer || !restoredMockSession || restoredMockSession.submitted) return;
    restoredMockSession.answers[Number(answer.dataset.autosaveMockAnswer)] = answer.value;
    const top = window.scrollY;
    renderRestoredMockSession();
    window.scrollTo(0, top);
    scheduleSessionAutosave("answer");
  });


  const progressTransferKeys = [progressStorageKey, originalBookProgressStorageKey, sessionAutosaveStorageKey, studySessionsStorageKey];
  const progressImportBackupKey = "final-sbas-progress-import-backup-v1";

  function collectLocalProgressExport() {
    const stores = {};
    progressTransferKeys.forEach((key) => {
      const value = localStorage.getItem(key);
      if (value !== null) stores[key] = value;
    });
    return {
      app: "Final FRCA SBA Question Bank",
      format: "final-sbas-progress-export",
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      questionBankCount: questions.length,
      stores,
    };
  }

  function downloadLocalProgress() {
    try {
      saveCurrentSessionDraft("export");
      const payload = collectLocalProgressExport();
      const stamp = new Date().toISOString().slice(0, 10);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Final_FRCA_SBA_Progress_${stamp}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    } catch (error) {
      console.error("Progress export failed", error);
      return false;
    }
  }

  function validateProgressImport(payload) {
    if (!payload || typeof payload !== "object") throw new Error("This is not a valid progress file.");
    if (payload.format !== "final-sbas-progress-export" || payload.app !== "Final FRCA SBA Question Bank") throw new Error("This file was not exported by Final FRCA SBA Question Bank.");
    if (Number(payload.schemaVersion) !== 1 || !payload.stores || typeof payload.stores !== "object") throw new Error("Unsupported progress export format.");
    const clean = {};
    for (const key of progressTransferKeys) {
      if (!(key in payload.stores)) continue;
      const value = payload.stores[key];
      if (typeof value !== "string") throw new Error(`Invalid data for ${key}.`);
      JSON.parse(value);
      clean[key] = value;
    }
    if (!Object.keys(clean).length) throw new Error("The progress file contains no revision progress.");
    return clean;
  }

  function createProgressImportBackup() {
    const snapshot = {};
    progressTransferKeys.forEach((key) => {
      const value = localStorage.getItem(key);
      if (value !== null) snapshot[key] = value;
    });
    localStorage.setItem(progressImportBackupKey, JSON.stringify({ savedAt: new Date().toISOString(), stores: snapshot }));
  }

  async function importLocalProgressFile(file, status) {
    if (!file) return;
    try {
      const text = await file.text();
      const clean = validateProgressImport(JSON.parse(text));
      const exportedAt = (() => { try { return JSON.parse(text).exportedAt; } catch { return null; } })();
      const when = exportedAt ? new Date(exportedAt).toLocaleString() : "an earlier device";
      if (!window.confirm(`Import progress exported ${when}? This will replace the current local revision progress on this device. A local safety backup will be created first.`)) return;
      createProgressImportBackup();
      progressTransferKeys.forEach((key) => localStorage.removeItem(key));
      Object.entries(clean).forEach(([key, value]) => localStorage.setItem(key, value));
      if (status) status.textContent = "Progress imported. Reloading…";
      window.setTimeout(() => location.reload(), 250);
    } catch (error) {
      console.error("Progress import failed", error);
      if (status) status.textContent = `Import failed: ${error.message || "invalid file"}`;
    }
  }

  function enhanceHomeSecondaryActions(root) {
    const modeSection = root.querySelector(".mode-section");
    const progressSection = root.querySelector(".progress-section");
    if (!modeSection || !progressSection || root.querySelector(".home-secondary-section")) return;
    const review = reviewQueueData(readProgressData());
    const section = document.createElement("section");
    section.className = "home-secondary-section page-width";
    section.innerHTML = `
      <div class="home-secondary-heading"><div><p class="eyebrow">Continue your revision</p><h2>Review and discuss</h2></div></div>
      <div class="home-secondary-grid">
        <button class="home-action-card review" type="button" data-home-review>
          <div class="home-action-top"><div><h3>Review Questions</h3><p>Revisit questions that were incorrect, unanswered or flagged for another look.</p></div><span class="home-action-icon" aria-hidden="true">✓</span></div>
          <div class="home-action-meta"><span><strong>${review.total}</strong> ready</span><span>${review.incorrect} incorrect</span><span>${review.unanswered} unanswered</span><span>${review.flagged} flagged</span></div>
          <span class="home-action-link">Start review →</span>
        </button>
        <button class="home-action-card discussion" type="button" data-home-discussions>
          <div class="home-action-top"><div><h3>Discussions</h3><p>Browse shared question discussions and return to threads you have participated in.</p></div><span class="home-action-icon" aria-hidden="true">↗</span></div>
          <div class="home-action-meta"><span>Shared by canonical question</span><span>Recent · Topic · Book · My discussions</span></div>
          <span class="home-action-link">Browse discussions →</span>
        </button>
      </div>
      <div class="progress-transfer-panel" data-progress-transfer-panel>
        <div class="progress-transfer-row">
          <div class="progress-transfer-copy"><strong>Backup & transfer progress</strong><span>Export local scores, attempts, flags, autosaves and saved Study sessions. Firebase discussions are not included.</span></div>
          <div class="progress-transfer-actions"><button type="button" data-export-progress>Export progress</button><button type="button" data-import-progress>Import progress</button></div>
        </div>
        <div class="progress-transfer-status" role="status" aria-live="polite" data-progress-transfer-status></div>
        <input type="file" accept="application/json,.json" data-progress-import-file hidden>
      </div>
    `;
    modeSection.insertAdjacentElement("afterend", section);
    section.querySelector("[data-home-review]")?.addEventListener("click", () => {
      const queue = root.querySelector(".review-queue-row");
      if (queue) queue.click(); else setHash(["review"]);
    });
    section.querySelector("[data-home-discussions]")?.addEventListener("click", () => setHash(["discussions"]));
    const status = section.querySelector("[data-progress-transfer-status]");
    const fileInput = section.querySelector("[data-progress-import-file]");
    section.querySelector("[data-export-progress]")?.addEventListener("click", () => {
      status.textContent = downloadLocalProgress() ? "Progress export created." : "Unable to export progress on this browser.";
    });
    section.querySelector("[data-import-progress]")?.addEventListener("click", () => {
      fileInput.value = "";
      fileInput.click();
    });
    fileInput?.addEventListener("change", () => importLocalProgressFile(fileInput.files?.[0], status));
  }

  function enhanceMainApp() {
    if (!appRoot || appRoot.hidden) return;
    addOriginalBookCard(appRoot);
    renameExamMode(appRoot);
    refineHomePage(appRoot);
    enhanceHomeSecondaryActions(appRoot);
    enhanceAboutNotice(appRoot);
    enhanceProgressDashboard(appRoot);
    enhanceFreshResitButtons(appRoot);
    enhanceResetControls(appRoot);
    combineStudyByTopicCards(appRoot);
    combineMainNavigation(appRoot);
    makeModeCardsClickable(appRoot);
    enhanceExplanationImages(appRoot);
    enhanceCopyButtons(appRoot);
    enhanceSourceAcknowledgement(appRoot);
    enhanceQuestionNavigators(appRoot);
    enhanceResultQuestionNumbers(appRoot);
    addMockTimerBuilder(appRoot);
    startMockTimerIfNeeded(appRoot);
    startTopicTimerIfNeeded(appRoot);
    enhanceAutosaveResume(appRoot);
    const activeDraft = readSessionAutosave();
    if (appRoot.querySelector(".session-page .result-summary") && activeDraft && routesMatch(activeDraft.route, hashParts())) clearSessionAutosave();
    window.setTimeout(restoreSessionDraft, 0);
    if (appRoot.querySelector(".session-page") && !appRoot.querySelector(".result-summary")) {
      const current = captureCurrentSessionDraft();
      const saved = readSessionAutosave();
      if (current && current.identity !== saved?.identity) saveCurrentSessionDraft("render");
    }
  }

  let enhanceQueued = false;
  const observer = new MutationObserver(() => {
    if (enhanceQueued) return;
    enhanceQueued = true;
    requestAnimationFrame(() => {
      enhanceQueued = false;
      enhanceMainApp();
    });
  });
  if (appRoot) observer.observe(appRoot, { childList: true, subtree: true });
  window.addEventListener("hashchange", () => {
    rotateFooterVerse();
    stopMockTimer();
    restoredSessionId = null;
    teardownRestoredMockIfInactive();
    renderBookMode();
    renderTopicMode();
    window.setTimeout(() => {
      enhanceMainApp();
      restoreSessionDraft();
    }, 0);
  });

  document.addEventListener("click", (event) => {
    const label = event.target.closest("button")?.textContent.trim() || "";
    if (/^(?:Generate mock exam|Re-sit test)/i.test(label)) {
      clearSessionAutosave();
      resetSessionViewState();
    }
    saveCurrentSessionDraft("interaction");
    window.setTimeout(() => scheduleSessionAutosave("interaction"), 0);
  }, true);

  document.addEventListener("change", () => scheduleSessionAutosave("answer"), true);
  document.addEventListener("input", () => scheduleSessionAutosave("answer"), true);
  window.addEventListener("scroll", () => scheduleSessionAutosave("position"), { passive: true });
  window.addEventListener("pagehide", () => saveCurrentSessionDraft("pagehide"));
  window.addEventListener("beforeunload", () => saveCurrentSessionDraft("beforeunload"));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") saveCurrentSessionDraft("hidden");
  });
  window.setInterval(() => {
    if (document.visibilityState === "visible") saveCurrentSessionDraft("periodic");
  }, 15000);

  // Migrate an unfinished Study-mode autosave from v11.3 into the new
  // per-set Study store the first time v11.4 is opened.
  const existingStudyAutosave = readSessionAutosave();
  if (studyKeyForDraft(existingStudyAutosave)) writeStudySession(existingStudyAutosave);

  renderBookMode();
  renderTopicMode();
  installReliableMobileQuestionNavigation();
  enhanceMainApp();
  window.setTimeout(restoreSessionDraft, 0);
})();
