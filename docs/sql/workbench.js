"use strict";
const sqlLab = (() => {
  const examples = {
    inventory: [
      "Specimen inventory",
      "SELECT specimen_type, COUNT(*) AS vial_count\nFROM SPECIMEN\nGROUP BY specimen_type\nORDER BY specimen_type;",
    ],
    consent: [
      "Consent view",
      "SELECT vial_barcode, specimen_type, donor_consent_status\nFROM vw_deidentified_specimens\nWHERE donor_consent_status = 'WITHDRAWN';",
    ],
    history: [
      "Custody by vial",
      "SELECT s.vial_barcode, c.action_type, r.full_name, c.logged_at\nFROM CUSTODY_LOG c\nJOIN SPECIMEN s USING (specimen_id)\nJOIN RESEARCHER r USING (researcher_id)\nWHERE s.vial_barcode = 'VB-DNA-0008'\nORDER BY c.logged_at;",
    ],
    integrity: ["Integrity report", null],
    excursion: [
      "Test quarantine trigger",
      "INSERT INTO TEMPERATURE_LOG (dewar_id, recorded_temp_c) VALUES (2, -140);\n\nSELECT vial_barcode, quality_status\nFROM vw_deidentified_specimens\nWHERE dewar_id = 2 ORDER BY vial_barcode;",
    ],
    duplicate: [
      "Test slot uniqueness",
      "UPDATE SPECIMEN\nSET slot_id = (SELECT slot_id FROM SPECIMEN WHERE vial_barcode = 'VB-DNA-0002')\nWHERE vial_barcode = 'VB-DNA-0001';",
    ],
    triggers: ["Inspect triggers", null],
  };
  let draft = examples.inventory[1],
    result = null,
    catalog = [],
    busy = false,
    status = "",
    worker = null,
    loading = null;
  let schemaFilter = "",
    schemaError = "",
    loginError = "",
    nativeCredentials = null,
    pendingRequest = null,
    confirmedReset = false;
  const sandbox = () => !window.CRYO_CONFIG?.api;
  const sqlBase = () => (sandbox() ? "sql/" : "../docs/sql/");
  const engineLabel = () =>
    window.CRYO_CONFIG?.engineLabel || "MariaDB · XAMPP";
  function authorization() {
    const bytes = new TextEncoder().encode(
      nativeCredentials.username + ":" + nativeCredentials.password,
    );
    let binary = "";
    bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
    return "Basic " + btoa(binary);
  }
  function script(src) {
    return new Promise((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = sqlBase() + src;
      tag.onload = resolve;
      tag.onerror = () => {
        tag.remove();
        reject(
          new Error(
            "Could not load " +
              src +
              ". Extract the complete project and reopen it.",
          ),
        );
      };
      document.head.append(tag);
    });
  }
  // This function runs inside a worker. A long-running query can be stopped
  // even when SQLite is evaluating a recursive CTE or a large join.
  function workerMain() {
    let db, SQL;
    self.onmessage = async ({ data: msg }) => {
      try {
        if (msg.op === "init") {
          SQL = await initSqlJs();
          db = new SQL.Database();
          db.run(msg.fixture);
          db.run("PRAGMA foreign_keys=ON");
        }
        const sets = [];
        let error = "";
        if (msg.op === "run") {
          try {
            for (const stmt of db.iterateStatements(msg.sql)) {
              if (sets.length >= 20)
                throw new Error(
                  "Stopped before statement 21. Run the remaining SQL separately.",
                );
              const before = db.exec("SELECT total_changes()")[0].values[0][0];
              const columns = stmt.getColumnNames(),
                rows = [];
              let more = false;
              while (stmt.step()) {
                if (rows.length < 200)
                  rows.push(
                    stmt
                      .get()
                      .map((v) =>
                        v instanceof Uint8Array
                          ? "[BLOB " + v.length + " bytes]"
                          : typeof v === "string" && v.length > 8192
                            ? v.slice(0, 8192) + "…"
                            : v,
                      ),
                  );
                else more = true;
              }
              const after = db.exec("SELECT total_changes()")[0].values[0][0];
              sets.push({ columns, rows, more, changes: after - before });
            }
          } catch (e) {
            error = e.message;
          }
        }
        const objects = db.exec(
          "SELECT name, type FROM sqlite_master WHERE type IN ('table','view','trigger') AND name NOT LIKE 'sqlite_%' ORDER BY type,name",
        )[0];
        const schema = (objects?.values || []).map(([name, kind]) => ({
          name,
          kind,
        }));
        self.postMessage({ sets, error, schema });
      } catch (e) {
        self.postMessage({ error: e.message });
      }
    };
  }
  async function libraries() {
    if (!loading)
      loading = Promise.all([
        window.initSqlJs ? null : script("vendor/sql-asm.js"),
        window.CRYO_LAB ? null : script("fixture.js"),
      ]).catch((e) => {
        loading = null;
        throw e;
      });
    return loading;
  }
  function stop(reason) {
    worker?.terminate();
    worker = null;
    if (pendingRequest) pendingRequest.reject(new Error(reason));
    pendingRequest = null;
  }
  function requestWorker(message) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () =>
          stop(
            "Execution timed out. The SQL sandbox will reopen from the original sample.",
          ),
        12000,
      );
      const finish = (callback) => (value) => {
        clearTimeout(timer);
        pendingRequest = null;
        callback(value);
      };
      pendingRequest = { resolve: finish(resolve), reject: finish(reject) };
      worker.onmessage = (e) => pendingRequest?.resolve(e.data);
      worker.onerror = (e) => stop(e.message || "SQL worker stopped.");
      worker.postMessage(message);
    });
  }
  async function native(body) {
    const response = await fetch("./sql.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Cryo-Request": "sql",
        Authorization: authorization(),
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    if (response.status === 401) {
      const error = new Error("Sign in to use the SQL workbench.");
      error.status = 401;
      throw error;
    }
    const payload = await response.json();
    if (!response.ok)
      throw new Error(payload.error || "MySQL connection failed.");
    return payload;
  }
  async function openDatabase() {
    if (!sandbox()) return native({ op: "schema" });
    await libraries();
    if (!worker) {
      // Bundling the initializer into a Blob also works from a double-clicked
      // file:// ZIP extraction, where loading a worker script by URL is blocked.
      const code =
        "var initSqlJsPromise; var initSqlJs = " +
        window.initSqlJs.toString() +
        ";(" +
        workerMain.toString() +
        ")();";
      const url = URL.createObjectURL(
        new Blob([code], { type: "text/javascript" }),
      );
      try {
        worker = new Worker(url);
      } finally {
        URL.revokeObjectURL(url);
      }
      const state = await requestWorker({
        op: "init",
        fixture: window.CRYO_LAB.sql,
      });
      if (state.error) {
        stop(state.error);
        throw new Error(state.error);
      }
      return state;
    }
    return requestWorker({ op: "schema" });
  }
  function sample(key) {
    if (key === "integrity")
      return sandbox()
        ? window.CRYO_LAB?.integrity
        : "CALL sp_data_integrity_report();";
    if (key === "triggers")
      return sandbox()
        ? "SELECT name, tbl_name, sql\nFROM sqlite_master\nWHERE type = 'trigger'\nORDER BY name;"
        : "SHOW TRIGGERS;";
    return examples[key]?.[1];
  }
  function html() {
    const local = sandbox();
    return (
      pageIntro(
        "SQL workbench",
        local
          ? "Write SQL against a practice copy of the team’s database. Changes last for this tab’s SQL session."
          : "Sign in to browse the schema and run SQL against the configured MySQL database.",
      ) +
      '<div class="lab-grid"><aside class="panel lab-explorer">' +
      sectionHead(
        "Schema explorer",
        local ? "SQLite practice copy" : engineLabel(),
      ) +
      '<input id="lab-filter" aria-label="Filter schema objects" placeholder="Filter objects…" value="' +
      esc(schemaFilter) +
      '"><div id="lab-objects"></div></aside>' +
      '<div class="lab-main"><section class="panel">' +
      sectionHead(
        "SQL editor",
        local
          ? "Multiple statements supported"
          : "One statement or procedure call per run",
      ) +
      '<div class="lab-editor"><label for="lab-examples">Examples</label><select id="lab-examples">' +
      opt("", "Load an example…") +
      Object.entries(examples)
        .filter(([k]) => local || !["excursion", "duplicate"].includes(k))
        .map(([k, [label]]) => opt(k, label))
        .join("") +
      '</select><label class="lab-query-label" for="lab-query">Query</label><textarea id="lab-query" spellcheck="false" autocomplete="off">' +
      esc(draft) +
      "</textarea>" +
      '<div class="lab-actions"><button id="lab-run" class="btn primary">' +
      icon("code", 17) +
      'Run SQL</button><span class="hint">Ctrl / ⌘ + Enter</span>' +
      (local
        ? '<button id="lab-stop" class="btn" hidden>Stop query</button><button id="lab-reset" class="btn">Reset SQL sandbox</button>'
        : "") +
      "</div></div></section>" +
      '<section class="panel lab-results">' +
      sectionHead(
        "Query results",
        "Rows, affected records, and database errors",
      ) +
      '<div id="lab-output" aria-live="polite"></div></section></div></div>' +
      '<section class="panel lab-source">' +
      sectionHead(
        "Database implementation",
        "Original MariaDB source, stored procedures, and design documents.",
      ) +
      '<div class="resources">' +
      [
        ["SQL source", "Group02_Sec04_CSE311L_Cryo_Matrix.sql"],
        [
          "EER diagram",
          "Entity_Relationship_Diagram_Group02_Sec04_CSE311L_FALL2026.pdf",
        ],
        ["Logical schema", "Logical_Schema_Group02_Sec04_CSE311L_FALL2026.pdf"],
      ]
        .map(
          ([t, f]) =>
            '<a class="btn" target="_blank" rel="noopener" href="' +
            repo +
            "/blob/main/" +
            f +
            '">' +
            esc(t) +
            "</a>",
        )
        .join("") +
      "</div></section>"
    );
  }
  function objects() {
    const dst = $("#lab-objects");
    if (!dst) return;
    if (!sandbox() && !nativeCredentials) {
      dst.innerHTML =
        '<form id="lab-auth-form" class="lab-auth">' +
        '<p>Sign in to browse and run SQL against the Railway database.</p>' +
        (loginError
          ? '<p class="lab-error" role="alert">' + esc(loginError) + "</p>"
          : "") +
        '<label for="lab-auth-user">SQL workbench user</label>' +
        '<input id="lab-auth-user" name="username" autocomplete="username" required>' +
        '<label for="lab-auth-password">Password</label>' +
        '<input id="lab-auth-password" name="password" type="password" autocomplete="current-password" required>' +
        '<button class="btn primary" type="submit">Sign in</button></form>';
      return;
    }
    if (schemaError) {
      dst.innerHTML = '<p class="lab-error">' + esc(schemaError) + "</p>";
      return;
    }
    const emptyMessage = busy
      ? "Loading schema…"
      : schemaFilter
        ? "No objects match the filter."
        : sandbox()
          ? "No objects found in the practice database."
          : "No objects visible. Check the selected database and account privileges.";
    const list = catalog.filter((o) =>
      o.name.toLowerCase().includes(schemaFilter.toLowerCase()),
    );
    dst.innerHTML =
      (!sandbox()
        ? '<div class="lab-auth-session">Signed in as ' +
          esc(nativeCredentials.username) +
          '<button id="lab-signout" class="btn">Sign out</button></div>'
        : "") +
      ["table", "view", "trigger", "procedure", "function"]
        .map((kind) => {
          const group = list.filter((o) => o.kind === kind);
          if (!group.length) return "";
          return (
            "<details " +
            (["table", "view"].includes(kind) ? "open" : "") +
            "><summary>" +
            nice(kind) +
            "s · " +
            group.length +
            "</summary>" +
            group
              .map(
                (o) =>
                  '<button data-object="' +
                  esc(o.name) +
                  '" data-kind="' +
                  kind +
                  '">' +
                  esc(o.name) +
                  "</button>",
              )
              .join("") +
            "</details>"
          );
        })
        .join("") ||
      '<p class="empty">' + emptyMessage + "</p>";
  }
  function output() {
    if (!$("#lab-output")) return;
    $("#lab-run").disabled = busy;
    $("#lab-examples").disabled = busy;
    $("#lab-stop") && ($("#lab-stop").hidden = !busy);
    if ($("#lab-reset")) $("#lab-reset").disabled = busy;
    const sets = result?.sets || [];
    $("#lab-output").innerHTML =
      (status ? '<p class="lab-status">' + esc(status) + "</p>" : "") +
      sets
        .map(
          (s, i) =>
            '<div class="lab-set"><h3>Statement ' +
            (i + 1) +
            " · " +
            (s.columns.length
              ? s.rows.length + (s.more ? "+" : "") + " rows"
              : s.changes + " affected") +
            "</h3>" +
            (s.columns.length
              ? table(
                  s.columns.map(esc),
                  s.rows.map((r) =>
                    row(r.map((v) => (v === null ? "<em>NULL</em>" : esc(v)))),
                  ),
                  "Query returned zero rows.",
                )
              : "") +
            "</div>",
        )
        .join("") +
      (result?.error
        ? '<div class="lab-error" role="alert">' + esc(result.error) + "</div>"
        : "") +
      (!result && !status
        ? '<p class="empty">Run your query to see the result.</p>'
        : "");
  }
  async function mount() {
    objects();
    output();
    if (busy || catalog.length) return;
    if (!sandbox() && !nativeCredentials) {
      status = "Sign in to browse the schema and run SQL.";
      output();
      return;
    }
    busy = true;
    status = "Connecting to the database…";
    output();
    try {
      const res = await openDatabase();
      catalog = res.schema;
      schemaError = "";
      status = "";
    } catch (e) {
      if (e.status === 401) {
        nativeCredentials = null;
        loginError = "Sign-in failed. Check the workbench username and password.";
        schemaError = "";
        status = "";
      } else {
        schemaError = e.message;
      }
    } finally {
      busy = false;
      objects();
      output();
    }
  }
  async function run() {
    if (busy) return;
    if (!sandbox() && !nativeCredentials) {
      status = "Sign in to run SQL.";
      output();
      return;
    }
    const el = $("#lab-query");
    draft = el.value;
    const sql = (
      el.selectionStart !== el.selectionEnd
        ? el.value.slice(el.selectionStart, el.selectionEnd)
        : draft
    ).trim();
    if (!sql) {
      status = "Enter a statement to run.";
      result = null;
      output();
      return;
    }
    busy = true;
    confirmedReset = false;
    status = "Running SQL…";
    result = null;
    output();
    const start = performance.now();
    try {
      if (sandbox()) {
        if (!worker) await openDatabase();
        result = await requestWorker({ op: "run", sql });
        catalog = result.schema || [];
      } else {
        result = await native({ op: "run", sql });
        catalog = (await native({ op: "schema" })).schema;
      }
      schemaError = "";
      status =
        (result.error ? "Execution stopped" : "Completed") +
        " · " +
        Math.round(performance.now() - start) +
        " ms";
    } catch (e) {
      if (e.status === 401) {
        nativeCredentials = null;
        loginError = "Sign-in failed. Check the workbench username and password.";
        result = null;
        status = "";
      } else {
        result = { error: e.message };
        status = "";
        if (sandbox() && !worker) catalog = [];
      }
    } finally {
      busy = false;
      objects();
      output();
    }
  }
  document.addEventListener("submit", async (e) => {
    if (e.target.id !== "lab-auth-form") return;
    e.preventDefault();
    const form = e.target;
    nativeCredentials = {
      username: form.elements.username.value,
      password: form.elements.password.value,
    };
    loginError = "";
    catalog = [];
    await mount();
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "lab-query") draft = e.target.value;
    if (e.target.id === "lab-filter") {
      schemaFilter = e.target.value;
      objects();
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id !== "lab-examples" || !e.target.value) return;
    draft = sample(e.target.value) || "";
    $("#lab-query").value = draft;
    e.target.value = "";
    $("#lab-query").focus();
  });
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "lab-signout") {
      nativeCredentials = null;
      loginError = "";
      schemaError = "";
      catalog = [];
      result = null;
      status = "Sign in to browse the schema and run SQL.";
      objects();
      output();
      return;
    }
    if (b.id === "lab-run") return run();
    if (b.id === "lab-stop")
      return stop(
        "Query stopped. The SQL sandbox will reopen from the original sample.",
      );
    if (b.id === "lab-reset" && !busy) {
      if (!confirmedReset) {
        confirmedReset = true;
        b.textContent = "Confirm reset";
        status = "Reset discards changes made in this SQL sandbox.";
        output();
        return;
      }
      confirmedReset = false;
      b.textContent = "Reset SQL sandbox";
      stop("Sandbox reset.");
      catalog = [];
      result = null;
      await mount();
      return;
    }
    if (!b.dataset.object || busy) return;
    const name = b.dataset.object,
      kind = b.dataset.kind;
    if (!sandbox())
      draft =
        "SHOW CREATE " +
        kind.toUpperCase() +
        " `" +
        name.replaceAll("`", "``") +
        "`;";
    else
      draft =
        "SELECT sql\nFROM sqlite_master\nWHERE name = '" +
        name.replaceAll("'", "''") +
        "';";
    $("#lab-query").value = draft;
    await run();
  });
  document.addEventListener("keydown", (e) => {
    if (
      e.target.id === "lab-query" &&
      (e.ctrlKey || e.metaKey) &&
      e.key === "Enter"
    ) {
      e.preventDefault();
      run();
    }
  });
  return { html, mount };
})();
