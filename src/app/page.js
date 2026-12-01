
"use client";
import { useState, useEffect, useRef } from "react";
import {
  ChevronDown,
  UploadCloud,
  Search,
  Download,
  Edit,
  Trash,
  Plus,
  RefreshCw,
  FileText,
  File,
} from "lucide-react";
import { formData } from "./form-data";

// ---------- STORAGE (IndexedDB: much larger than localStorage, so photos fit) ----------
const DB_NAME = "nama-fieldsight";
const STORE = "kv";
const KEY = "workRecords";

const openDb = () =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const idbGet = async () => {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
};

const idbSet = async (value) => {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
};

// ---------- IMAGE HELPERS ----------
const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

// Shrinks phone photos (often 3-10 MB) to ~100-200 KB so they can be stored and exported.
const compressImage = (file, maxSize = 1000, quality = 0.7) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = async () => {
      try {
        const img = await loadImage(reader.result);
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsDataURL(file);
  });

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

const todayStr = () => new Date().toISOString().split("T")[0];

export default function Home() {
  const [beforePhoto, setBeforePhoto] = useState(null);
  const [afterPhoto, setAfterPhoto] = useState(null);
  
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [teamName, setTeamName] = useState("");
  const [categories, setCategories] = useState("");
  const [ss, setSs] = useState("");
  const [place, setPlace] = useState("");
  const [feederName, setFeederName] = useState("");
  const [txNo, setTxNo] = useState("");
  const [mtrNos, setMtrNos] = useState("");
  const [location, setLocation] = useState("");
  const [remark, setRemark] = useState("");

  const [selectedLineOf, setSelectedLineOf] = useState("");
  const [selectedIssue, setSelectedIssue] = useState("");
  const [selectedMaterial, setSelectedMaterial] = useState("");
  const [issues, setIssues] = useState([]);
  const [materials, setMaterials] = useState([]);
  
  const [workRecords, setWorkRecords] = useState([]);
  const [deletedRecords, setDeletedRecords] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRecords, setSelectedRecords] = useState(new Set());

  const beforePhotoRef = useRef(null);
  const afterPhotoRef = useRef(null);

  const [loaded, setLoaded] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [busy, setBusy] = useState(false);

  // Load saved records (and move any old localStorage records into IndexedDB)
  useEffect(() => {
    (async () => {
      try {
        let saved = await idbGet();
        if (!saved) {
          const old = localStorage.getItem("workRecords");
          if (old) {
            saved = JSON.parse(old);
            await idbSet(saved);
            localStorage.removeItem("workRecords");
          }
        }
        if (saved) setWorkRecords(saved);
      } catch (err) {
        console.error(err);
        setStatusMsg("COULD NOT LOAD SAVED RECORDS: " + (err?.message || err));
      } finally {
        setLoaded(true);
      }
    })();
    navigator.storage?.persist?.();
  }, []);

  // Save whenever records change (only after the first load, so we never overwrite with an empty list)
  useEffect(() => {
    if (!loaded) return;
    idbSet(workRecords).catch((err) => {
      console.error(err);
      setStatusMsg("COULD NOT SAVE RECORDS (STORAGE FULL?): " + (err?.message || err));
    });
  }, [workRecords, loaded]);

  const handlePhotoChange = (setter) => async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      setter(await compressImage(file));
    } catch (err) {
      console.error(err);
      setStatusMsg("COULD NOT READ THIS PHOTO. PLEASE TRY ANOTHER IMAGE.");
    }
    e.target.value = "";
  };
  const handleBeforePhotoChange = handlePhotoChange(setBeforePhoto);
  const handleAfterPhotoChange = handlePhotoChange(setAfterPhoto);

  const handleLineOfChange = (e) => {
    const lineOf = e.target.value;
    setSelectedLineOf(lineOf);
    setSelectedIssue("");
    setIssues(lineOf ? Object.keys(formData[lineOf]) : []);
    setMaterials([]);
  };

  const handleIssueChange = (e) => {
    const issue = e.target.value;
    setSelectedIssue(issue);
    setMaterials(issue ? formData[selectedLineOf][issue] : []);
  };

  const clearForm = () => {
    setDate(new Date().toISOString().split('T')[0]);
    setTeamName("");
    setCategories("");
    setSs("");
    setPlace("");
    setFeederName("");
    setTxNo("");
    setSelectedLineOf("");
    setSelectedIssue("");
    setSelectedMaterial("");
    setMtrNos("");
    setLocation("");
    setRemark("");
    setBeforePhoto(null);
    setAfterPhoto(null);
    if (beforePhotoRef.current) beforePhotoRef.current.value = "";
    if (afterPhotoRef.current) afterPhotoRef.current.value = "";
    setEditingIndex(null);
  };

  const handleSaveRecord = () => {
    const newRecord = {
      date,
      teamName,
      place,
      feederName,
      txNo,
      line: selectedLineOf,
      issue: selectedIssue,
      materials: selectedMaterial,
      mtrNos,
      location,
      beforePhoto,
      afterPhoto,
      remark,
    };

    if (editingIndex !== null) {
      const updatedRecords = [...workRecords];
      updatedRecords[editingIndex] = newRecord;
      setWorkRecords(updatedRecords);
    } else {
      setWorkRecords([...workRecords, newRecord]);
    }
    clearForm();
  };

  const handleEditRecord = (index) => {
    const recordToEdit = filteredRecords[index];
    const originalIndex = workRecords.findIndex(record => record === recordToEdit);

    setDate(recordToEdit.date);
    setTeamName(recordToEdit.teamName);
    setPlace(recordToEdit.place);
    setFeederName(recordToEdit.feederName);
    setTxNo(recordToEdit.txNo);
    setSelectedLineOf(recordToEdit.line);
    setIssues(recordToEdit.line ? Object.keys(formData[recordToEdit.line]) : []);
    setSelectedIssue(recordToEdit.issue);
    setMaterials(recordToEdit.issue ? formData[recordToEdit.line][recordToEdit.issue] : []);
    setSelectedMaterial(recordToEdit.materials);
    setMtrNos(recordToEdit.mtrNos);
    setLocation(recordToEdit.location);
    setBeforePhoto(recordToEdit.beforePhoto);
    setAfterPhoto(recordToEdit.afterPhoto);
    setRemark(recordToEdit.remark);
    setEditingIndex(originalIndex);
    window.scrollTo(0, 0);
  };

  const handleDeleteRecord = (index) => {
    const recordToDelete = filteredRecords[index];
    const originalIndex = workRecords.findIndex(record => record === recordToDelete);
    const updatedRecords = [...workRecords];
    updatedRecords.splice(originalIndex, 1);
    setWorkRecords(updatedRecords);
  };

  const handleDeleteAllRecords = () => {
    setDeletedRecords(workRecords);
    setWorkRecords([]);
  };

  const handleRecoverAllRecords = () => {
    setWorkRecords(deletedRecords);
    setDeletedRecords([]);
  };

  const handleDownloadAllPdf = async () => {
    if (workRecords.length === 0) {
      setStatusMsg("NO RECORDS TO EXPORT.");
      return;
    }
    setBusy(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");

      const doc = new jsPDF("l", "mm", "a4");
      doc.setFontSize(14);
      doc.text("NAMA FIELDSIGHT", 10, 12);
      doc.setFontSize(10);
      doc.text("NAMA ELECTRICITY DISTRIBUTION COMPANY - RUSTAQ", 10, 18);
      doc.text(`WORK RECORDS (${workRecords.length})   |   EXPORTED: ${todayStr()}`, 10, 24);

      const head = [["SL.NO.", "DATE", "TEAM", "PLACE", "FEEDER", "TX NO", "LINE", "ISSUE", "MATERIALS", "MTR/NOS", "LOCATION", "BEFORE", "AFTER", "REMARK"]];
      const body = workRecords.map((r, i) => [
        i + 1, r.date, r.teamName, r.place, r.feederName, r.txNo, r.line,
        r.issue, r.materials, r.mtrNos, r.location, "", "", r.remark,
      ]);

      const PHOTO_BOX = 30; // mm

      autoTable(doc, {
        head,
        body,
        startY: 28,
        margin: { left: 10, right: 10, bottom: 12 },
        styles: { fontSize: 6.5, cellPadding: 1.5, valign: "middle", halign: "center", overflow: "linebreak" },
        headStyles: { fillColor: [22, 160, 133], textColor: 255, fontStyle: "bold" },
        bodyStyles: { minCellHeight: PHOTO_BOX + 4 },
        columnStyles: {
          0: { cellWidth: 8 }, 1: { cellWidth: 16 }, 2: { cellWidth: 20 }, 3: { cellWidth: 18 },
          4: { cellWidth: 18 }, 5: { cellWidth: 14 }, 6: { cellWidth: 12 }, 7: { cellWidth: 18 },
          8: { cellWidth: 22 }, 9: { cellWidth: 14 }, 10: { cellWidth: 22 },
          11: { cellWidth: PHOTO_BOX + 2 }, 12: { cellWidth: PHOTO_BOX + 2 }, 13: { cellWidth: 20 },
        },
        didDrawCell: (data) => {
          if (data.section !== "body") return;
          if (data.column.index !== 11 && data.column.index !== 12) return;
          const record = workRecords[data.row.index];
          const photo = data.column.index === 11 ? record.beforePhoto : record.afterPhoto;
          if (!photo) return;
          try {
            const props = doc.getImageProperties(photo);
            const ratio = Math.min(PHOTO_BOX / props.width, PHOTO_BOX / props.height);
            const w = props.width * ratio;
            const h = props.height * ratio;
            const x = data.cell.x + (data.cell.width - w) / 2;
            const y = data.cell.y + (data.cell.height - h) / 2;
            doc.addImage(photo, props.fileType, x, y, w, h);
          } catch (err) {
            console.error("PDF image error", err);
          }
        },
        didDrawPage: () => {
          const pageNo = doc.internal.getNumberOfPages();
          doc.setFontSize(8);
          doc.text(`PAGE ${pageNo}`, doc.internal.pageSize.getWidth() - 10, doc.internal.pageSize.getHeight() - 5, { align: "right" });
        },
      });

      doc.save(`work-records-${todayStr()}.pdf`);
    } catch (err) {
      console.error(err);
      setStatusMsg("PDF EXPORT FAILED: " + (err?.message || err));
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadExcel = async () => {
    if (workRecords.length === 0) {
      setStatusMsg("NO RECORDS TO EXPORT.");
      return;
    }
    setBusy(true);
    try {
      const mod = await import("exceljs");
      const ExcelJS = mod.default || mod;

      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("Work Records");

      const columns = [
        { header: "SL.NO.", width: 8 },
        { header: "DATE", width: 12 },
        { header: "TEAM NAME", width: 24 },
        { header: "PLACE", width: 18 },
        { header: "FEEDER", width: 18 },
        { header: "TX NO", width: 12 },
        { header: "LINE", width: 10 },
        { header: "ISSUE", width: 18 },
        { header: "MATERIALS", width: 22 },
        { header: "MTR/NOS", width: 12 },
        { header: "LOCATION", width: 24 },
        { header: "BEFORE PHOTO", width: 26 },
        { header: "AFTER PHOTO", width: 26 },
        { header: "REMARK", width: 30 },
      ];
      sheet.columns = columns.map((c) => ({ header: c.header, width: c.width }));

      const headerRow = sheet.getRow(1);
      headerRow.height = 22;
      headerRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF16A085" } };
        cell.alignment = { vertical: "middle", horizontal: "center" };
        cell.border = { top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" } };
      });

      const ROW_HEIGHT_PT = 120;          // ~160 px
      const BOX_W = 170, BOX_H = 150;     // px box for each photo
      const COL_PX = 26 * 7 + 5;          // approx pixel width of a 26-wide column

      for (let i = 0; i < workRecords.length; i++) {
        const r = workRecords[i];
        const row = sheet.addRow([
          i + 1, r.date, r.teamName, r.place, r.feederName, r.txNo, r.line,
          r.issue, r.materials, r.mtrNos, r.location, "", "", r.remark,
        ]);
        row.height = ROW_HEIGHT_PT;
        row.eachCell({ includeEmpty: true }, (cell) => {
          cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
          cell.border = { top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" } };
        });

        const photos = [r.beforePhoto, r.afterPhoto];
        for (let k = 0; k < photos.length; k++) {
          const photo = photos[k];
          if (!photo) continue;
          try {
            const img = await loadImage(photo);
            const ratio = Math.min(BOX_W / img.width, BOX_H / img.height, 1);
            const w = Math.round(img.width * ratio);
            const h = Math.round(img.height * ratio);
            const imageId = workbook.addImage({ base64: photo, extension: "jpeg" });
            const col = 11 + k; // zero-based: column L = 11, M = 12
            sheet.addImage(imageId, {
              tl: { col: col + Math.max(0, (COL_PX - w) / 2 / COL_PX), row: row.number - 1 + 0.05 },
              ext: { width: w, height: h },
              editAs: "oneCell",
            });
          } catch (err) {
            console.error("Excel image error", err);
          }
        }
      }

      sheet.views = [{ state: "frozen", ySplit: 1 }];

      const buffer = await workbook.xlsx.writeBuffer();
      downloadBlob(
        new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
        `work-records-${todayStr()}.xlsx`
      );
    } catch (err) {
      console.error(err);
      setStatusMsg("EXCEL EXPORT FAILED: " + (err?.message || err));
    } finally {
      setBusy(false);
    }
  };

  const filteredRecords = workRecords.filter(record => {
    const query = searchQuery.toLowerCase();
    return Object.values(record).some(value =>
      String(value).toLowerCase().includes(query)
    );
  });
  
    const handleSelectAll = (e) => {
    if (e.target.checked) {
      const allRecordIds = new Set(filteredRecords.map((_, i) => i));
      setSelectedRecords(allRecordIds);
    } else {
      setSelectedRecords(new Set());
    }
  };

  const handleSelectRecord = (index) => {
"use client";
import { useState, useEffect, useRef } from "react";
import {
  ChevronDown,
  UploadCloud,
  Search,
  Download,
  Edit,
  Trash,
  Plus,
  RefreshCw,
  FileText,
  File,
} from "lucide-react";
import { formData } from "./form-data";

// ---------- STORAGE (IndexedDB: much larger than localStorage, so photos fit) ----------
const DB_NAME = "nama-fieldsight";
const STORE = "kv";
const KEY = "workRecords";

const openDb = () =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const idbGet = async () => {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
};

const idbSet = async (value) => {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
};

// ---------- IMAGE HELPERS ----------
const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

// Shrinks phone photos (often 3-10 MB) to ~100-200 KB so they can be stored and exported.
const compressImage = (file, maxSize = 1000, quality = 0.7) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = async () => {
      try {
        const img = await loadImage(reader.result);
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsDataURL(file);
  });

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

const todayStr = () => new Date().toISOString().split("T")[0];

export default function Home() {
  const [beforePhoto, setBeforePhoto] = useState(null);
  const [afterPhoto, setAfterPhoto] = useState(null);
  
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [teamName, setTeamName] = useState("");
  const [categories, setCategories] = useState("");
  const [ss, setSs] = useState("");
  const [place, setPlace] = useState("");
  const [feederName, setFeederName] = useState("");
  const [txNo, setTxNo] = useState("");
  const [mtrNos, setMtrNos] = useState("");
  const [location, setLocation] = useState("");
  const [remark, setRemark] = useState("");

  const [selectedLineOf, setSelectedLineOf] = useState("");
  const [selectedIssue, setSelectedIssue] = useState("");
  const [selectedMaterial, setSelectedMaterial] = useState("");
  const [issues, setIssues] = useState([]);
  const [materials, setMaterials] = useState([]);
  
  const [workRecords, setWorkRecords] = useState([]);
  const [deletedRecords, setDeletedRecords] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRecords, setSelectedRecords] = useState(new Set());

  const beforePhotoRef = useRef(null);
  const afterPhotoRef = useRef(null);

  const [loaded, setLoaded] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [busy, setBusy] = useState(false);

  // Load saved records (and move any old localStorage records into IndexedDB)
  useEffect(() => {
    (async () => {
      try {
        let saved = await idbGet();
        if (!saved) {
          const old = localStorage.getItem("workRecords");
          if (old) {
            saved = JSON.parse(old);
            await idbSet(saved);
            localStorage.removeItem("workRecords");
          }
        }
        if (saved) setWorkRecords(saved);
      } catch (err) {
        console.error(err);
        setStatusMsg("COULD NOT LOAD SAVED RECORDS: " + (err?.message || err));
      } finally {
        setLoaded(true);
      }
    })();
    navigator.storage?.persist?.();
  }, []);

  // Save whenever records change (only after the first load, so we never overwrite with an empty list)
  useEffect(() => {
    if (!loaded) return;
    idbSet(workRecords).catch((err) => {
      console.error(err);
      setStatusMsg("COULD NOT SAVE RECORDS (STORAGE FULL?): " + (err?.message || err));
    });
  }, [workRecords, loaded]);

  const handlePhotoChange = (setter) => async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      setter(await compressImage(file));
    } catch (err) {
      console.error(err);
      setStatusMsg("COULD NOT READ THIS PHOTO. PLEASE TRY ANOTHER IMAGE.");
    }
    e.target.value = "";
  };
  const handleBeforePhotoChange = handlePhotoChange(setBeforePhoto);
  const handleAfterPhotoChange = handlePhotoChange(setAfterPhoto);

  const handleLineOfChange = (e) => {
    const lineOf = e.target.value;
    setSelectedLineOf(lineOf);
    setSelectedIssue("");
    setIssues(lineOf ? Object.keys(formData[lineOf]) : []);
    setMaterials([]);
  };

  const handleIssueChange = (e) => {
    const issue = e.target.value;
    setSelectedIssue(issue);
    setMaterials(issue ? formData[selectedLineOf][issue] : []);
  };

  const clearForm = () => {
    setDate(new Date().toISOString().split('T')[0]);
    setTeamName("");
    setCategories("");
    setSs("");
    setPlace("");
    setFeederName("");
    setTxNo("");
    setSelectedLineOf("");
    setSelectedIssue("");
    setSelectedMaterial("");
    setMtrNos("");
    setLocation("");
    setRemark("");
    setBeforePhoto(null);
    setAfterPhoto(null);
    if (beforePhotoRef.current) beforePhotoRef.current.value = "";
    if (afterPhotoRef.current) afterPhotoRef.current.value = "";
    setEditingIndex(null);
  };

  const handleSaveRecord = () => {
    const newRecord = {
      date,
      teamName,
      place,
      feederName,
      txNo,
      line: selectedLineOf,
      issue: selectedIssue,
      materials: selectedMaterial,
      mtrNos,
      location,
      beforePhoto,
      afterPhoto,
      remark,
    };

    if (editingIndex !== null) {
      const updatedRecords = [...workRecords];
      updatedRecords[editingIndex] = newRecord;
      setWorkRecords(updatedRecords);
    } else {
      setWorkRecords([...workRecords, newRecord]);
    }
    clearForm();
  };

  const handleEditRecord = (index) => {
    const recordToEdit = filteredRecords[index];
    const originalIndex = workRecords.findIndex(record => record === recordToEdit);

    setDate(recordToEdit.date);
    setTeamName(recordToEdit.teamName);
    setPlace(recordToEdit.place);
    setFeederName(recordToEdit.feederName);
    setTxNo(recordToEdit.txNo);
    setSelectedLineOf(recordToEdit.line);
    setIssues(recordToEdit.line ? Object.keys(formData[recordToEdit.line]) : []);
    setSelectedIssue(recordToEdit.issue);
    setMaterials(recordToEdit.issue ? formData[recordToEdit.line][recordToEdit.issue] : []);
    setSelectedMaterial(recordToEdit.materials);
    setMtrNos(recordToEdit.mtrNos);
    setLocation(recordToEdit.location);
    setBeforePhoto(recordToEdit.beforePhoto);
    setAfterPhoto(recordToEdit.afterPhoto);
    setRemark(recordToEdit.remark);
    setEditingIndex(originalIndex);
    window.scrollTo(0, 0);
  };

  const handleDeleteRecord = (index) => {
    const recordToDelete = filteredRecords[index];
    const originalIndex = workRecords.findIndex(record => record === recordToDelete);
    const updatedRecords = [...workRecords];
    updatedRecords.splice(originalIndex, 1);
    setWorkRecords(updatedRecords);
  };

  const handleDeleteAllRecords = () => {
    setDeletedRecords(workRecords);
    setWorkRecords([]);
  };

  const handleRecoverAllRecords = () => {
    setWorkRecords(deletedRecords);
    setDeletedRecords([]);
  };

  const handleDownloadAllPdf = async () => {
    if (workRecords.length === 0) {
      setStatusMsg("NO RECORDS TO EXPORT.");
      return;
    }
    setBusy(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");

      const doc = new jsPDF("l", "mm", "a4");
      doc.setFontSize(14);
      doc.text("NAMA FIELDSIGHT", 10, 12);
      doc.setFontSize(10);
      doc.text("NAMA ELECTRICITY DISTRIBUTION COMPANY - RUSTAQ", 10, 18);
      doc.text(`WORK RECORDS (${workRecords.length})   |   EXPORTED: ${todayStr()}`, 10, 24);

      const head = [["SL.NO.", "DATE", "TEAM", "PLACE", "FEEDER", "TX NO", "LINE", "ISSUE", "MATERIALS", "MTR/NOS", "LOCATION", "BEFORE", "AFTER", "REMARK"]];
      const body = workRecords.map((r, i) => [
        i + 1, r.date, r.teamName, r.place, r.feederName, r.txNo, r.line,
        r.issue, r.materials, r.mtrNos, r.location, "", "", r.remark,
      ]);

      const PHOTO_BOX = 30; // mm

      autoTable(doc, {
        head,
        body,
        startY: 28,
        margin: { left: 10, right: 10, bottom: 12 },
        styles: { fontSize: 6.5, cellPadding: 1.5, valign: "middle", halign: "center", overflow: "linebreak" },
        headStyles: { fillColor: [22, 160, 133], textColor: 255, fontStyle: "bold" },
        bodyStyles: { minCellHeight: PHOTO_BOX + 4 },
        columnStyles: {
          0: { cellWidth: 8 }, 1: { cellWidth: 16 }, 2: { cellWidth: 20 }, 3: { cellWidth: 18 },
          4: { cellWidth: 18 }, 5: { cellWidth: 14 }, 6: { cellWidth: 12 }, 7: { cellWidth: 18 },
          8: { cellWidth: 22 }, 9: { cellWidth: 14 }, 10: { cellWidth: 22 },
          11: { cellWidth: PHOTO_BOX + 2 }, 12: { cellWidth: PHOTO_BOX + 2 }, 13: { cellWidth: 20 },
        },
        didDrawCell: (data) => {
          if (data.section !== "body") return;
          if (data.column.index !== 11 && data.column.index !== 12) return;
          const record = workRecords[data.row.index];
          const photo = data.column.index === 11 ? record.beforePhoto : record.afterPhoto;
          if (!photo) return;
          try {
            const props = doc.getImageProperties(photo);
            const ratio = Math.min(PHOTO_BOX / props.width, PHOTO_BOX / props.height);
            const w = props.width * ratio;
            const h = props.height * ratio;
            const x = data.cell.x + (data.cell.width - w) / 2;
            const y = data.cell.y + (data.cell.height - h) / 2;
            doc.addImage(photo, props.fileType, x, y, w, h);
          } catch (err) {
            console.error("PDF image error", err);
          }
        },
        didDrawPage: () => {
          const pageNo = doc.internal.getNumberOfPages();
          doc.setFontSize(8);
          doc.text(`PAGE ${pageNo}`, doc.internal.pageSize.getWidth() - 10, doc.internal.pageSize.getHeight() - 5, { align: "right" });
        },
      });

      doc.save(`work-records-${todayStr()}.pdf`);
    } catch (err) {
      console.error(err);
      setStatusMsg("PDF EXPORT FAILED: " + (err?.message || err));
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadExcel = async () => {
    if (workRecords.length === 0) {
      setStatusMsg("NO RECORDS TO EXPORT.");
      return;
    }
    setBusy(true);
    try {
      const mod = await import("exceljs");
      const ExcelJS = mod.default || mod;

      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("Work Records");

      const columns = [
        { header: "SL.NO.", width: 8 },
        { header: "DATE", width: 12 },
        { header: "TEAM NAME", width: 24 },
        { header: "PLACE", width: 18 },
        { header: "FEEDER", width: 18 },
        { header: "TX NO", width: 12 },
        { header: "LINE", width: 10 },
        { header: "ISSUE", width: 18 },
        { header: "MATERIALS", width: 22 },
        { header: "MTR/NOS", width: 12 },
        { header: "LOCATION", width: 24 },
        { header: "BEFORE PHOTO", width: 26 },
        { header: "AFTER PHOTO", width: 26 },
        { header: "REMARK", width: 30 },
      ];
      sheet.columns = columns.map((c) => ({ header: c.header, width: c.width }));

      const headerRow = sheet.getRow(1);
      headerRow.height = 22;
      headerRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF16A085" } };
        cell.alignment = { vertical: "middle", horizontal: "center" };
        cell.border = { top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" } };
      });

      const ROW_HEIGHT_PT = 120;          // ~160 px
      const BOX_W = 170, BOX_H = 150;     // px box for each photo
      const COL_PX = 26 * 7 + 5;          // approx pixel width of a 26-wide column

      for (let i = 0; i < workRecords.length; i++) {
        const r = workRecords[i];
        const row = sheet.addRow([
          i + 1, r.date, r.teamName, r.place, r.feederName, r.txNo, r.line,
          r.issue, r.materials, r.mtrNos, r.location, "", "", r.remark,
        ]);
        row.height = ROW_HEIGHT_PT;
        row.eachCell({ includeEmpty: true }, (cell) => {
          cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
          cell.border = { top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" } };
        });

        const photos = [r.beforePhoto, r.afterPhoto];
        for (let k = 0; k < photos.length; k++) {
          const photo = photos[k];
          if (!photo) continue;
          try {
            const img = await loadImage(photo);
            const ratio = Math.min(BOX_W / img.width, BOX_H / img.height, 1);
            const w = Math.round(img.width * ratio);
            const h = Math.round(img.height * ratio);
            const imageId = workbook.addImage({ base64: photo, extension: "jpeg" });
            const col = 11 + k; // zero-based: column L = 11, M = 12
            sheet.addImage(imageId, {
              tl: { col: col + Math.max(0, (COL_PX - w) / 2 / COL_PX), row: row.number - 1 + 0.05 },
              ext: { width: w, height: h },
              editAs: "oneCell",
            });
          } catch (err) {
            console.error("Excel image error", err);
          }
        }
      }

      sheet.views = [{ state: "frozen", ySplit: 1 }];

      const buffer = await workbook.xlsx.writeBuffer();
      downloadBlob(
        new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
        `work-records-${todayStr()}.xlsx`
      );
    } catch (err) {
      console.error(err);
      setStatusMsg("EXCEL EXPORT FAILED: " + (err?.message || err));
    } finally {
      setBusy(false);
    }
  };

  const filteredRecords = workRecords.filter(record => {
    const query = searchQuery.toLowerCase();
    return Object.values(record).some(value =>
      String(value).toLowerCase().includes(query)
    );
  });
  
    const handleSelectAll = (e) => {
    if (e.target.checked) {
      const allRecordIds = new Set(filteredRecords.map((_, i) => i));
      setSelectedRecords(allRecordIds);
    } else {
      setSelectedRecords(new Set());
    }
  };

  const handleSelectRecord = (index) => {
    const newSelectedRecords = new Set(selectedRecords);
    if (newSelectedRecords.has(index)) {
      newSelectedRecords.delete(index);
    } else {
      newSelectedRecords.add(index);
    }
    setSelectedRecords(newSelectedRecords);
  };


  return (
    <div className="bg-gray-100 min-h-screen font-sans">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl font-bold text-gray-800">NAMA FIELDSIGHT</h1>
          <p className="text-lg font-semibold">
            <span className="text-red-600">⚡ NAMA ELECTRICITY DISTRIBUTION COMPANY ⚡</span> - <span className="text-green-600">RUSTAQ</span>
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-8 sm:px-6 lg:px-8">
        {statusMsg && (
          <div className="mb-6 flex items-start justify-between gap-4 rounded-lg border border-red-300 bg-red-50 p-4 text-red-700">
            <span>{statusMsg}</span>
            <button type="button" onClick={() => setStatusMsg("")} className="font-bold">X</button>
          </div>
        )}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-12">
          <h2 className="text-3xl font-bold mb-2 text-gray-800">{editingIndex !== null ? "Edit Work Record" : "Create Work Record"}</h2>
          <p className="text-gray-500 mb-8">
            Fill in the details of the field work performed below.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Form fields */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"/>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Team Name</label>
              <div className="relative">
                <select value={teamName} onChange={(e) => setTeamName(e.target.value)} className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg appearance-none focus:ring-2 focus:ring-green-500">
                  <option value="">Select Team</option>
                  <option>RUSTAQ EMERGENCY</option>
                  <option>HAZAM EMERGENCY</option>
                  <option>HOQAIN EMERGENCY</option>
                  <option>KHAFDI EMERGENCY</option>
                  <option>AWABI EMERGENCY</option>
                  <option>RUSTAQ MAINTENANCE - 1</option>
                  <option>HAZAM MAINTENANCE - 2</option>
                  <option>RUSTAQ ASSET SECURITY - 1</option>
                  <option>HAZAM ASSET SECURITY - 2</option>
                  <option>OTHERS</option>
                </select>
                <ChevronDown className="h-5 w-5 text-gray-400 absolute right-3 top-3 pointer-events-none" />
              </div>
            </div>
            
             <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Place</label>
              <input type="text" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="e.g., Al Ghashab" className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"/>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Feeder Name</label>
              <input type="text" value={feederName} onChange={(e) => setFeederName(e.target.value)} placeholder="e.g., Al Ghashab Feeder 1" className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"/>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">TX No</label>
         
