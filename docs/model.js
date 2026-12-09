"use strict";
const DEMO_KEY = "cryomatrix.workspace.v1";
const LIVE = window.CRYO_CONFIG?.api;
const types = {
  GENOMIC_DNA: "Genomic DNA",
  CRYO_PLASMA: "Cryo-plasma",
  TISSUE_CULTURE: "Tissue culture",
};
const names = {
  RETRIEVE: "Check-out",
  RETURN: "Return",
  TRANSFER: "Transfer",
  DEPOSIT: "Deposit",
  DISPOSE: "Disposal",
};
const byId = (rows, key, id) =>
  rows.find((row) => Number(row[key]) === Number(id));
const byDewar = (rows, id) =>
  rows.filter((row) => Number(row.dewar_id) === Number(id));
const freeSlots = (d) =>
  d.slots.filter((s) => !d.specimens.some((v) => v.slot_id === s.slot_id));
const isOutside = (r, d) =>
  r.recorded_temp_c < d.min_safe_temp_c ||
  r.recorded_temp_c > d.max_safe_temp_c;
const nextId = (rows, key) => Math.max(0, ...rows.map((r) => r[key])) + 1;
const requireValue = (condition, message) => {
  if (!condition) throw new Error(message);
};
const slotLabel = (s) =>
  s
    ? "D" +
      String(s.dewar_id).padStart(2, "0") +
      " / " +
      [s.rack_code, s.cryobox_code, s.slot_code].join(" / ")
    : "Unassigned";
function actions(v) {
  if (v.quality_status === "DISCARDED") return [];
  return v.slot_id
    ? ["RETRIEVE", "TRANSFER", "DISPOSE"]
    : ["RETURN", "DISPOSE"];
}
const approvals = {
  APPROVED: "Approved",
  UNDER_REVIEW: "Under review",
  SUSPENDED: "Suspended",
  EXPIRED: "Expired",
};
const protocolUses = (d, id) =>
  d.custody.filter((c) => Number(c.protocol_id) === Number(id)).length;
function changeProtocol(d, p) {
  const old =
    p.op !== "protocol_create" &&
    byId(d.protocols, "protocol_id", p.protocol_id);
  requireValue(
    p.op === "protocol_create" || old,
    "This protocol no longer exists.",
  );
  if (p.op === "protocol_delete") {
    requireValue(
      !protocolUses(d, old.protocol_id),
      "This protocol is referenced by custody records and cannot be deleted. Change its status instead.",
    );
    d.protocols = d.protocols.filter((r) => r !== old);
    return old.protocol_code + " deleted.";
  }
  const code = String(p.protocol_code || "")
    .trim()
    .toUpperCase();
  requireValue(
    /^[A-Z0-9][A-Z0-9-]{0,29}$/.test(code),
    "Use 1–30 letters, numbers or hyphens for the protocol code.",
  );
  requireValue(
    Object.hasOwn(approvals, p.approval_status),
    "Choose an approval status.",
  );
  requireValue(
    !d.protocols.some((r) => r.protocol_code === code && r !== old),
    "Another protocol already uses this code.",
  );
  if (old) {
    old.protocol_code = code;
    old.approval_status = p.approval_status;
    return code + " updated.";
  }
  d.protocols.push({
    protocol_id: nextId(d.protocols, "protocol_id"),
    protocol_code: code,
    approval_status: p.approval_status,
  });
  return code + " created.";
}
function clock() {
  const now = new Date();
  return new Date(now - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");
}
function place(d, v, slot) {
  const dw = slot && byId(d.dewars, "dewar_id", slot.dewar_id);
  for (const key of [
    "slot_id",
    "dewar_id",
    "rack_code",
    "cryobox_code",
    "slot_code",
  ])
    v[key] = slot?.[key] ?? null;
  v.lab_zone = dw?.lab_zone ?? null;
}
function authorize(d, p) {
  requireValue(
    byId(d.researchers, "researcher_id", p.researcher_id)?.clearance_status ===
      "CLEARED",
    "Choose a researcher with clearance.",
  );
  requireValue(
    byId(d.protocols, "protocol_id", p.protocol_id)?.approval_status ===
      "APPROVED",
    "Choose an approved protocol.",
  );
}
function logEvent(d, p, v, slot, action) {
  d.custody.push({
    custody_id: nextId(d.custody, "custody_id"),
    specimen_id: v.specimen_id,
    researcher_id: Number(p.researcher_id),
    protocol_id: Number(p.protocol_id),
    slot_id: slot.slot_id,
    action_type: action,
    logged_at: clock(),
  });
}
function changeDemo(d, p) {
  if (p.op === "temperature") {
    const dw = byId(d.dewars, "dewar_id", p.dewar_id),
      temp = Number(p.temperature);
    requireValue(
      dw &&
        p.temperature !== "" &&
        Number.isFinite(temp) &&
        temp >= -273.15 &&
        temp <= 9999.99,
      "Enter a valid temperature.",
    );
    const r = {
      temp_log_id: nextId(d.temperatures, "temp_log_id"),
      dewar_id: dw.dewar_id,
      recorded_temp_c: temp,
      recorded_at: clock(),
    };
    d.temperatures.push(r);
    let flagged = 0;
    if (isOutside(r, dw))
      for (const v of byDewar(d.specimens, dw.dewar_id))
        if (v.quality_status === "VIABLE") {
          v.quality_status = "QUARANTINED";
          flagged++;
        }
    return isOutside(r, dw)
      ? "Excursion recorded. " + flagged + " viable vial(s) quarantined."
      : "Reading recorded within range.";
  }
  if (String(p.op).startsWith("protocol_")) return changeProtocol(d, p);
  authorize(d, p);
  const target = byId(freeSlots(d), "slot_id", p.slot_id);
  if (p.op === "register") {
    const ref = byId(d.specimens, "specimen_id", p.reference);
    requireValue(
      ref?.donor_consent_status === "GRANTED",
      "Choose a reference with granted donor consent.",
    );
    requireValue(target, "Choose an available storage slot.");
    const barcode = p.barcode.trim().toUpperCase();
    requireValue(
      /^[A-Z0-9][A-Z0-9-]{0,29}$/.test(barcode),
      "Use 1–30 letters, numbers or hyphens for the barcode.",
    );
    requireValue(
      !d.specimens.some((v) => v.vial_barcode.toUpperCase() === barcode),
      "This barcode is already registered.",
    );
    requireValue(
      Object.hasOwn(types, p.type) && /^\d{4}-\d{2}-\d{2}$/.test(p.expiration),
      "Choose a specimen type and expiration date.",
    );
    const v = {
      specimen_id: nextId(d.specimens, "specimen_id"),
      vial_barcode: barcode,
      specimen_type: p.type,
      freeze_thaw_count: 0,
      expiration_date: p.expiration,
      quality_status: "VIABLE",
      concentration_ng_ul: null,
      anticoagulant_type: null,
      passage_number: null,
    };
    if (p.type === "GENOMIC_DNA") {
      requireValue(
        Number(p.subtype) > 0 && Number(p.subtype) <= 999999.99,
        "Enter a positive concentration up to 999999.99.",
      );
      v.concentration_ng_ul = Number(p.subtype);
    } else if (p.type === "TISSUE_CULTURE") {
      requireValue(
        Number.isInteger(Number(p.subtype)) &&
          Number(p.subtype) >= 1 &&
          Number(p.subtype) <= 200,
        "Passage must be from 1 to 200.",
      );
      v.passage_number = Number(p.subtype);
    } else {
      requireValue(
        ["EDTA", "HEPARIN", "CITRATE", "ACD"].includes(p.subtype),
        "Choose an anticoagulant.",
      );
      v.anticoagulant_type = p.subtype;
    }
    for (const key of [
      "donor_birth_year",
      "donor_biological_sex",
      "donor_consent_status",
    ])
      v[key] = ref[key];
    place(d, v, target);
    d.specimens.push(v);
    logEvent(d, p, v, target, "DEPOSIT");
    return barcode + " registered and deposited.";
  }
  requireValue(p.op === "custody", "Unknown operation.");
  const v = byId(d.specimens, "specimen_id", p.specimen_id);
  requireValue(
    v && actions(v).includes(p.action),
    "This action is unavailable for the current vial state.",
  );
  const source = byId(d.slots, "slot_id", v.slot_id);
  requireValue(
    Number(v.slot_id || 0) === Number(p.source || 0),
    "The storage location changed. Reopen the vial.",
  );
  if (p.action === "RETRIEVE") {
    requireValue(
      v.freeze_thaw_count < 20,
      "This vial has reached its freeze-thaw limit.",
    );
    v.freeze_thaw_count++;
    place(d, v, null);
  } else if (p.action === "DISPOSE") {
    const last = d.custody
      .filter((c) => c.specimen_id === v.specimen_id)
      .sort(
        (a, b) =>
          b.logged_at.localeCompare(a.logged_at) || b.custody_id - a.custody_id,
      )[0];
    const where = source || byId(d.slots, "slot_id", last?.slot_id);
    requireValue(where, "No previous location is recorded for this vial.");
    v.quality_status = "DISCARDED";
    place(d, v, null);
    logEvent(d, p, v, where, "DISPOSE");
    return "Disposal recorded for " + v.vial_barcode + ".";
  } else {
    requireValue(target, "Choose an available destination.");
    place(d, v, target);
  }
  logEvent(d, p, v, p.action === "RETRIEVE" ? source : target, p.action);
  return names[p.action] + " recorded for " + v.vial_barcode + ".";
}
function readDemo() {
  const saved = localStorage.getItem(DEMO_KEY);
  return saved ? JSON.parse(saved) : structuredClone(CRYO_SEED);
}
async function api(p) {
  const options = p
    ? {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Cryo-Request": "workspace",
        },
        body: JSON.stringify(p),
      }
    : {};
  const res = await fetch(LIVE, {
    ...options,
    cache: "no-store",
    credentials: "same-origin",
  });
  const body = await res.json();
  requireValue(res.ok, body.error || "The database request failed.");
  return body;
}
async function saveChange(p) {
  if (LIVE) return api(p);
  const save = () => {
    const state = readDemo();
    const message = changeDemo(state, p);
    localStorage.setItem(DEMO_KEY, JSON.stringify(state));
    return { state, message };
  };
  return navigator.locks ? navigator.locks.request(DEMO_KEY, save) : save();
}
