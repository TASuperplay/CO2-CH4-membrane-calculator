// ============================================================
// CO2/CH4 Membrane Separation Calculator
// app.js
//
// Required input IDs in index.html:
// runName, xF, xR, yP, R, PF, PR, PP, area
//
// Required output IDs:
// F, P, stage, co2Rec, ch4Loss, ch4Rec, alpha,
// co2Perm, ch4Perm, permSelectivity
// ============================================================

const $ = id => document.getElementById(id);

let current = null;

const key = 'membrane-balance-history-v2';


// ============================================================
// Utility functions
// ============================================================

function n(id) {
  return Number($(id).value);
}


function fmt(v, d = 3) {

  return Number.isFinite(v)
    ? v.toLocaleString(
        'ja-JP',
        {
          maximumFractionDigits: d,
          minimumFractionDigits: d
        }
      )
    : '--';
}


// ============================================================
// Main calculation
// ============================================================

function calculate() {

  // ----------------------------------------------------------
  // Input
  // ----------------------------------------------------------

  const xF = n('xF') / 100;
  const xR = n('xR') / 100;
  const yP = n('yP') / 100;

  const R = n('R');

  // Pressure [MPaA]
  const PF = n('PF');
  const PR = n('PR');
  const PP = n('PP');

  // Membrane area [cm2]
  const area = n('area');

  const err = $('error');

  err.style.display = 'none';


  // ----------------------------------------------------------
  // Input validation
  // ----------------------------------------------------------

  const errors = [];

  [
    ['xF', xF],
    ['xR', xR],
    ['yP', yP]
  ].forEach(([k, v]) => {

    if (
      !Number.isFinite(v) ||
      v < 0 ||
      v > 1
    ) {

      errors.push(
        `${k}は0～100%で入力してください。`
      );
    }
  });


  if (
    !Number.isFinite(R) ||
    R <= 0
  ) {

    errors.push(
      '非透過流量は0より大きい値を入力してください。'
    );
  }


  if (
    Math.abs(yP - xF) < 1e-9
  ) {

    errors.push(
      'yPとxFが同一のため、供給流量を計算できません。'
    );
  }


  if (
    xR <= 0 ||
    xR >= 1 ||
    yP <= 0 ||
    yP >= 1
  ) {

    errors.push(
      '分離係数計算にはxR、yPが0%超100%未満である必要があります。'
    );
  }


  if (
    !Number.isFinite(PF) ||
    PF <= 0
  ) {

    errors.push(
      '供給圧力PFは0より大きい値を入力してください。'
    );
  }


  if (
    !Number.isFinite(PR) ||
    PR <= 0
  ) {

    errors.push(
      '非透過圧力PRは0より大きい値を入力してください。'
    );
  }


  if (
    !Number.isFinite(PP) ||
    PP < 0
  ) {

    errors.push(
      '透過圧力PPは0以上の値を入力してください。'
    );
  }


  if (
    !Number.isFinite(area) ||
    area <= 0
  ) {

    errors.push(
      '膜面積は0より大きい値を入力してください。'
    );
  }


  if (PP >= PF) {

    errors.push(
      '透過圧力PPは供給圧力PFより低くしてください。'
    );
  }


  if (errors.length) {

    err.textContent = errors.join(' ');

    err.style.display = 'block';

    $('status').textContent = '要確認';
    $('status').className = 'pill bad';

    $('saveBtn').disabled = true;

    current = null;

    return;
  }


  // ==========================================================
  // Material balance
  // ==========================================================

  // Feed flow rate
  //
  // F = R * (yP - xR) / (yP - xF)

  const F =
    R *
    (yP - xR) /
    (yP - xF);


  // Permeate flow rate

  const P =
    F - R;


  // Stage cut

  const stage =
    P / F;


  // ==========================================================
  // CO2 balance
  // ==========================================================

  const co2FeedFlow =
    F * xF;


  const co2RetFlow =
    R * xR;


  const co2PermFlow =
    P * yP;


  // CO2 recovery to permeate

  const co2Rec =
    co2PermFlow /
    co2FeedFlow;


  // ==========================================================
  // CH4 balance
  // ==========================================================

  const ch4FeedFlow =
    F * (1 - xF);


  const ch4RetFlow =
    R * (1 - xR);


  const ch4PermFlow =
    P * (1 - yP);


  // CH4 loss to permeate

  const ch4Loss =
    ch4PermFlow /
    ch4FeedFlow;


  // CH4 recovery to retentate

  const ch4Rec =
    ch4RetFlow /
    ch4FeedFlow;


  // ==========================================================
  // Apparent CO2/CH4 separation factor
  // ==========================================================

  const alpha =
    (
      yP /
      (1 - yP)
    )
    /
    (
      xR /
      (1 - xR)
    );


  // ==========================================================
  // Average partial pressure difference
  //
  // Arithmetic mean of feed-side inlet and retentate-side
  // outlet partial pressures is used.
  //
  // Pressure unit = MPaA
  // ==========================================================


  // CO2 high-pressure-side mean partial pressure

  const pCO2High =
    (
      PF * xF +
      PR * xR
    ) / 2;


  // CO2 permeate-side partial pressure

  const pCO2Low =
    PP * yP;


  // CO2 partial pressure difference [MPa]

  const dpCO2 =
    pCO2High -
    pCO2Low;


  // CH4 high-pressure-side mean partial pressure

  const pCH4High =
    (
      PF * (1 - xF) +
      PR * (1 - xR)
    ) / 2;


  // CH4 permeate-side partial pressure

  const pCH4Low =
    PP * (1 - yP);


  // CH4 partial pressure difference [MPa]

  const dpCH4 =
    pCH4High -
    pCH4Low;


  // ==========================================================
  // Check partial pressure difference
  // ==========================================================

  if (
    dpCO2 <= 0 ||
    dpCH4 <= 0
  ) {

    err.textContent =
      '分圧差が0以下です。供給圧力、非透過圧力、透過圧力およびガス組成を確認してください。';

    err.style.display = 'block';

    $('status').textContent = '要確認';
    $('status').className = 'pill bad';

    $('saveBtn').disabled = true;

    current = null;

    return;
  }


  // ==========================================================
  // Pressure conversion
  //
  // 1 MPa = approximately 750.0617 cmHg
  // ==========================================================

  const MPA_TO_CMHG = 750.0617;


  const dpCO2_cmHg =
    dpCO2 *
    MPA_TO_CMHG;


  const dpCH4_cmHg =
    dpCH4 *
    MPA_TO_CMHG;


  // ==========================================================
  // Flow conversion
  //
  // mL/min = cm3/min
  //
  // GPU:
  //
  // 1 GPU =
  // 1e-6 cm3(STP) /
  // (cm2 * s * cmHg)
  //
  // Therefore:
  //
  // flow [mL/min] / 60
  //
  // converts to cm3/s
  //
  // Note:
  // Flow meter basis should be consistent with STP/NTP definition.
  // ==========================================================

  const co2Flow_s =
    co2PermFlow / 60;


  const ch4Flow_s =
    ch4PermFlow / 60;


  // ==========================================================
  // Permeance [GPU]
  // ==========================================================

  const co2Perm =
    (
      co2Flow_s /
      (
        area *
        dpCO2_cmHg
      )
    ) *
    1e6;


  const ch4Perm =
    (
      ch4Flow_s /
      (
        area *
        dpCH4_cmHg
      )
    ) *
    1e6;


  // ==========================================================
  // Permeance selectivity
  // ==========================================================

  const permSelectivity =
    co2Perm /
    ch4Perm;


  // ==========================================================
  // Final consistency check
  // ==========================================================

  const valuesToCheck = [

    F,
    P,
    stage,

    co2Rec,
    ch4Loss,
    ch4Rec,

    alpha,

    dpCO2,
    dpCH4,

    co2Perm,
    ch4Perm,

    permSelectivity
  ];


  if (
    !valuesToCheck.every(Number.isFinite) ||
    F < R ||
    P < 0
  ) {

    err.textContent =
      '入力組成の整合性を確認してください。計算条件が物質収支を満足していません。';

    err.style.display = 'block';

    $('status').textContent = '要確認';
    $('status').className = 'pill bad';

    $('saveBtn').disabled = true;

    current = null;

    return;
  }


  // ==========================================================
  // Save current calculation
  // ==========================================================

  current = {

    date:
      new Date().toISOString(),

    run:
      $('runName').value.trim() ||
      'Run',

    xF,
    xR,
    yP,

    R,

    PF,
    PR,
    PP,

    area,

    F,
    P,

    stage,

    co2Rec,

    ch4Loss,

    ch4Rec,

    alpha,

    dpCO2,

    dpCH4,

    co2Perm,

    ch4Perm,

    permSelectivity
  };


  // ==========================================================
  // Display results
  // ==========================================================

  $('F').textContent =
    fmt(F);


  $('P').textContent =
    fmt(P);


  $('stage').textContent =
    fmt(
      stage * 100,
      2
    );


  $('co2Rec').textContent =
    fmt(
      co2Rec * 100,
      2
    );


  $('ch4Loss').textContent =
    fmt(
      ch4Loss * 100,
      2
    );


  $('ch4Rec').textContent =
    fmt(
      ch4Rec * 100,
      2
    );


  $('alpha').textContent =
    fmt(
      alpha,
      2
    );


  $('co2Perm').textContent =
    fmt(
      co2Perm,
      2
    );


  $('ch4Perm').textContent =
    fmt(
      ch4Perm,
      2
    );


  $('permSelectivity').textContent =
    fmt(
      permSelectivity,
      2
    );


  $('status').textContent =
    '計算可能';


  $('status').className =
    'pill ok';


  $('saveBtn').disabled =
    false;
}


// ============================================================
// History
// ============================================================

function history() {

  try {

    return (
      JSON.parse(
        localStorage.getItem(key)
      ) || []
    );

  } catch {

    return [];
  }
}


function setHistory(h) {

  localStorage.setItem(
    key,
    JSON.stringify(h)
  );

  render();
}


// ============================================================
// Render history table
// ============================================================

function render() {

  const h =
    history();

  const body =
    $('historyBody');


  body.innerHTML =
    '';


  $('emptyHistory').style.display =
    h.length
      ? 'none'
      : 'block';


  h.forEach(
    (r, i) => {

      const tr =
        document.createElement('tr');


      tr.innerHTML = `

        <td>${esc(r.run)}</td>

        <td>${fmt(r.xF * 100, 2)}%</td>

        <td>${fmt(r.xR * 100, 2)}%</td>

        <td>${fmt(r.yP * 100, 2)}%</td>

        <td>${fmt(r.R)}</td>

        <td>${fmt(r.F)}</td>

        <td>${fmt(r.P)}</td>

        <td>${fmt(r.stage * 100, 2)}%</td>

        <td>${fmt(r.co2Rec * 100, 2)}%</td>

        <td>${fmt(r.ch4Loss * 100, 2)}%</td>

        <td>${fmt(r.alpha, 2)}</td>

        <td>
          <button data-i="${i}">
            削除
          </button>
        </td>

      `;


      body.appendChild(tr);
    }
  );


  body
    .querySelectorAll('button')
    .forEach(
      b => {

        b.onclick = () => {

          const h =
            history();

          h.splice(
            Number(b.dataset.i),
            1
          );

          setHistory(h);
        };
      }
    );
}


// ============================================================
// Escape HTML
// ============================================================

function esc(s) {

  return String(s).replace(
    /[&<>'"]/g,
    c => (
      {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[c]
    )
  );
}


// ============================================================
// Button events
// ============================================================

$('calcBtn').onclick =
  calculate;


// Save

$('saveBtn').onclick =
  () => {

    if (current) {

      const h =
        history();

      h.unshift(
        current
      );

      setHistory(h);


      $('runName').value =
        `Run-${String(
          h.length + 1
        ).padStart(
          2,
          '0'
        )}`;
    }
  };


// Reset result display

$('resetBtn').onclick =
  () => {

    [
      'F',
      'P',
      'stage',
      'co2Rec',
      'ch4Loss',
      'ch4Rec',
      'alpha',
      'co2Perm',
      'ch4Perm',
      'permSelectivity'

    ].forEach(
      id => {

        $(id).textContent =
          '--';
      }
    );


    $('status').textContent =
      '未計算';


    $('status').className =
      'pill';


    $('saveBtn').disabled =
      true;


    current =
      null;
  };


// Clear history

$('clearBtn').onclick =
  () => {

    if (
      confirm(
        '保存履歴をすべて削除しますか？'
      )
    ) {

      setHistory([]);
    }
  };


// ============================================================
// CSV output
// ============================================================

$('csvBtn').onclick =
  () => {

    const h =
      history();


    if (!h.length) {

      return alert(
        '保存データがありません。'
      );
    }


    const rows = [

      [

        'Run',

        '日時',

        '供給CO2 xF',

        '非透過CO2 xR',

        '透過CO2 yP',

        '非透過流量 R',

        '供給圧力 PF',

        '非透過圧力 PR',

        '透過圧力 PP',

        '膜面積',

        '供給流量 F',

        '透過流量 P',

        'Stage cut',

        'CO2回収率',

        'CH4ロス率',

        '非透過CH4回収率',

        'CO2/CH4見掛け分離係数',

        'CO2分圧差 MPa',

        'CH4分圧差 MPa',

        'CO2 Permeance GPU',

        'CH4 Permeance GPU',

        'CO2/CH4 Permeance選択性'
      ],


      ...h.map(
        r => [

          r.run,

          r.date,

          r.xF,

          r.xR,

          r.yP,

          r.R,

          r.PF,

          r.PR,

          r.PP,

          r.area,

          r.F,

          r.P,

          r.stage,

          r.co2Rec,

          r.ch4Loss,

          r.ch4Rec,

          r.alpha,

          r.dpCO2,

          r.dpCH4,

          r.co2Perm,

          r.ch4Perm,

          r.permSelectivity
        ]
      )
    ];


    const csv =
      '\ufeff' +
      rows
        .map(
          row =>
            row
              .map(
                v =>
                  `"${String(v)
                    .replaceAll(
                      '"',
                      '""'
                    )}"`
              )
              .join(',')
        )
        .join('\r\n');


    const a =
      document.createElement('a');


    a.href =
      URL.createObjectURL(
        new Blob(
          [csv],
          {
            type:
              'text/csv'
          }
        )
      );


    a.download =
      'CO2_CH4_膜分離計算履歴.csv';


    a.click();


    URL.revokeObjectURL(
      a.href
    );
  };


// ============================================================
// Network status
// ============================================================

function network() {

  const online =
    navigator.onLine;


  $('onlineBadge').textContent =
    online
      ? 'オンライン'
      : 'オフライン';


  $('onlineBadge').style.background =
    online
      ? '#d9ead3'
      : '#fff2cc';
}


window.addEventListener(
  'online',
  network
);


window.addEventListener(
  'offline',
  network
);


network();


// ============================================================
// Initial rendering
// ============================================================

render();

calculate();


// ============================================================
// Service Worker
// ============================================================

if (
  'serviceWorker' in navigator
) {

  window.addEventListener(
    'load',
    () =>
      navigator.serviceWorker.register(
        './sw.js'
      )
  );
}
