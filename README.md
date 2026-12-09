# CryoMatrix

CryoMatrix is Team 02’s genomic specimen repository and cold-chain telemetry ledger for CSE311L at North South University. The web workspace follows a specimen from its subtype and consent record to its storage coordinates, custody history, and dewar temperature readings.

## Open the workspace

**Browser demo.** Open `docs/index.html` in a current desktop browser. For a local HTTP preview, run `python -m http.server 8000 --directory docs` from the project root and open `http://localhost:8000`. No build or package installation is needed. Changes stay in this browser. **Overview → Reset demo** restores the SQL sample.

**GitHub Pages.** Place the project files at the root of the team repository on `main`. Under **Settings → Pages → Build and deployment**, select **Deploy from a branch**, choose **main** and **/docs**, then save. After deployment succeeds, open **Visit site** and copy that URL for submission. The public UI runs the browser demo. [GitHub publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

**XAMPP.** The same screens can read and write the local MariaDB database through the PHP endpoint. Follow [XAMPP setup](xampp/README.md).

## What to demonstrate

| Screen | Database work shown |
| --- | --- |
| Overview | Current inventory and occupancy, quality flags, recent custody records, and dated temperature readings per dewar |
| Specimen registry | Barcode search, quality and subtype filters, DNA concentration, plasma anticoagulant, tissue passage, expiry, freeze-thaw count, registration and initial deposit |
| Storage map | Lab zone → dewar → rack → cryobox → slot, including vacancies and the vial occupying each coordinate |
| Chain of custody | Researcher clearance, protocol approval, append-only movement history, checkout, transfer, return, and historical disposal records |
| Thermal telemetry | Stored readings, dewar-specific limits, excursion detection, and automatic quarantine of currently viable vials |
| Clinical protocols | Full CRUD on `CLINICAL_PROTOCOL`: create, edit code and approval status, delete protocols no custody record references |
| Consent view | Birth year, biological sex, and consent status from the de-identified view; donor names and IDs are excluded from the UI data |
| SQL workbench | Write and run custom SQL, explore schema definitions, inspect result grids and database errors, and run the six-check integrity report |

The clean starting state has **24 specimens, 21 occupied slots out of 30, four dewars, 46 custody events, and 24 temperature readings**. The SQL installs its excursion trigger after importing historical readings. A new excursion affects the viable specimens in that dewar at the time of the new reading.

## Five-minute review

| Time | Demonstration |
| --- | --- |
| 0:00–0:45 | Open Overview. Point out 70% occupancy and the historical excursion on Dewar 04. Use the chart date selector to compare the two sampling days. |
| 0:45–1:45 | Search for VB-DNA-0001. Open the vial, show its DNA concentration and current slot, and record a check-out. Show the empty slot and the incremented freeze-thaw count. |
| 1:45–2:40 | Find the vial again. Record a return into a vacant slot under an approved protocol. Open its custody history to show the researcher, timestamp, and coordinates. |
| 2:40–3:40 | In Thermal telemetry, record −140 °C for Dewar 02. Its upper limit is −150 °C. Open the registry’s Quarantined filter to inspect affected vials. |
| 3:40–4:25 | In Consent view, filter to Withdrawn. The sample contains two such vials. Open Register vial in the registry to show that these references cannot be used for a new donation. |
| 4:25–5:00 | Open **Developer → SQL workbench**. Run **Specimen inventory**, edit the query, then load **Integrity report**. Use **Test slot uniqueness** to show an actual constraint rejection. |

The ice-blue workspace groups inventory and storage. Mint highlights available actions and viable records. Quarantine uses amber plus a text label. The shared barcode opens the same specimen record from search results, storage, consent, or custody.

## CRUD demonstration (XAMPP)

Run these from `http://localhost/cryomatrix/xampp/` so every change goes to MySQL. Show each result in phpMyAdmin or the SQL workbench afterwards.

| Operation | Where in the UI | SQL that runs |
| --- | --- | --- |
| **Create** | Clinical protocols → New protocol; Specimen registry → Register vial; Thermal telemetry → Record reading | `INSERT INTO CLINICAL_PROTOCOL`; `INSERT INTO SPECIMEN` + subtype + `CALL sp_log_custody(…,'DEPOSIT')`; `INSERT INTO TEMPERATURE_LOG` |
| **Read** | Every screen loads from the database on open | `SELECT` from `vw_deidentified_specimens`, `DEWAR`, `STORAGE_SLOT`, `RESEARCHER`, `CLINICAL_PROTOCOL`, `CUSTODY_LOG`, `TEMPERATURE_LOG` |
| **Update** | Clinical protocols → Edit; vial → Record custody action (check-out, transfer, return) | `UPDATE CLINICAL_PROTOCOL SET protocol_code=?, approval_status=?`; the custody trigger updates `SPECIMEN.slot_id` and `freeze_thaw_count` |
| **Delete** | Clinical protocols → Delete (unused protocol); vial → Record custody action → Disposal | `DELETE FROM CLINICAL_PROTOCOL`; `DISPOSE` marks the vial `DISCARDED` and frees its slot |

Suggested order: create `IRB-2026-DEMO-001` as Under review, edit it to Approved, use it for a vial check-out (its Delete button now disables because a custody record references it), then create and delete a second protocol. Finish by disposing a vial and showing it as Discarded.

## SQL workbench

Open **Developer → SQL workbench**. Type your SQL or choose an example. Click **Run SQL** or press **Ctrl+Enter** (**⌘+Enter** on Mac). Highlight part of the editor to run only that selection. Select a schema object to inspect its definition. Results show up to 200 rows per statement.

- **Browser demo / GitHub Pages.** A bundled sql.js SQLite engine runs locally on an independent practice copy of the original 11 tables, de-identified view, nine translated triggers, and seed records. Donor names use sample labels. Try joins, subqueries, writes, schema changes, and constraint checks. Multiple statements execute in order. Use explicit transactions for rollback. The copy lasts until reload or **Reset SQL sandbox**. **Overview → Reset demo** applies to the operational screens separately.
- **XAMPP.** The editor sends a single statement or procedure call directly to MariaDB. Use this mode for MySQL-specific syntax, native types and collations, stored procedures, and verification of the exact submitted SQL. Configure the local developer account in [XAMPP setup](xampp/README.md). Database grants determine writable objects.
- **Reproducibility.** Run `python tools/build_sql_lab.py` after changing the submitted SQL. The bundled sql.js 1.14.1 distribution and its license are in `docs/sql/vendor/`.

## Repository layout

- `docs/` — GitHub Pages frontend, original dewar illustration, and de-identified SQL sample.
- `xampp/` — PHP entry point and database API for local Apache and MariaDB.
- `tools/build_demo_seed.py` — Regenerates the browser fixture from the team SQL using Python’s standard library.
- `Group02_Sec04_CSE311L_Cryo_Matrix.sql` — Source schema, constraints, seed records, view, triggers, and procedures.
- The two root PDFs contain the team’s EER diagram and logical schema.

## Team and course

| Member | Student ID | Proposal role |
| --- | --- | --- |
| Parthib Sikder | 2523550042 | Lead Database Architect & Backend Developer |
| Faizuddin Safa | 2523028642 | Conceptual Data Modeler & SQL Query Engineer |
| Moumita Haider Oishe | 2512709642 | Frontend UI/UX & Dashboard Developer |
| Tasnim Nishat | 2513765042 | Data Integrity, QA & Documentation Lead |

North South University, Department of Electrical and Computer Engineering. CSE311L, Database Management System Lab, Section 04, Fall 2026. Faculty: Rifat Ahmed Hassan (RIH). Lab instructor: Md. Amanullah Shah.

[Apache License 2.0](LICENSE)
