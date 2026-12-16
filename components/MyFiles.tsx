"use client";

import { useRouter } from "next/navigation";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    deleteLocalWorkbook,
    getLocalWorkbook,
    saveLocalWorkbook,
    listLocalWorkbooks,
    type LocalWorkbookSummary,
} from "../lib/local-workbooks";

import { createBackupText, parseBackupText, MAX_BACKUP_BYTES } from "../lib/workbook-backup.mjs";
import { sanitizeFileName } from "../lib/device-files";
import { usePlan } from "../lib/use-plan";
import UpgradeDialog from "./UpgradeDialog";
import { packCloudData, unpackCloudData } from "../lib/cloud-codec.mjs";

interface MyFilesProps {
    open: boolean;
    onClose: () => void;
    onOpen: (id: string) => void | Promise<void>;
    activeWorkbookId?: string | null;
}

function formatDate(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return date.toLocaleString("en-GB");
}

function errorMessage(
    error: unknown,
    fallback: string
): string {
    return error instanceof Error ? error.message : fallback;
}

function formatMegabytes(bytes: number): string {
    return (Math.round((bytes / 1_000_000) * 10) / 10).toString() + " MB";
}

const WRITE_KEY = "alimxl-write-docs-v2";

interface WriteDocRow {
    id: string;
    name: string;
    at: number;
}

function readWriteDocs(): WriteDocRow[] {
    if (typeof window === "undefined") return [];
    try {
        const raw = window.localStorage.getItem(WRITE_KEY);
        const parsed = raw
            ? (JSON.parse(raw) as { docs?: { id?: string; title?: string; at?: number }[] })
            : null;
        if (!parsed || !Array.isArray(parsed.docs)) return [];
        return parsed.docs
            .filter((d) => d && typeof d.id === "string" && d.id)
            .map((d) => ({
                id: d.id as string,
                name: (d.title || "").trim() || "Untitled document",
                at: typeof d.at === "number" ? d.at : 0,
            }));
    } catch {
        return [];
    }
}

export default function MyFiles({
    open,
    onClose,
    onOpen,
    activeWorkbookId = null,
}: MyFilesProps) {
    const [files, setFiles] = useState<
        LocalWorkbookSummary[]
    >([]);

    const [loading, setLoading] = useState(false);
    const [busyId, setBusyId] = useState<string | null>(
        null
    );
    const router = useRouter();
    const [error, setError] = useState("");

    const [notice, setNotice] = useState("");
    const restoreInput = useRef<HTMLInputElement>(null);
    const requestVersion = useRef(0);
    const actionLock = useRef(false);

    const refreshFiles = useCallback(async () => {
        const version = ++requestVersion.current;

        setLoading(true);
        setError("");

        try {
            const items = await listLocalWorkbooks();

            if (version === requestVersion.current) {
                setFiles(items);
            }
        } catch (cause) {
            if (version === requestVersion.current) {
                setError(
                    errorMessage(
                        cause,
                        "Could not load the workbook list."
                    )
                );
            }
        } finally {
            if (version === requestVersion.current) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        if (!open) {
            return;
        }

        let cancelled = false;

        // Start the refresh after the effect has completed. This keeps
        // the effect focused on scheduling external I/O and avoids
        // synchronous state updates during the effect body.
        void Promise.resolve().then(() => {
            if (!cancelled) {
                return refreshFiles();
            }
        });

        return () => {
            cancelled = true;
            requestVersion.current += 1;
        };
    }, [open, refreshFiles]);

    useEffect(() => {
        if (!open) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                // পেছনের স্প্রেডশিটে Escape পৌঁছানো বন্ধ করি।
                event.stopPropagation();

                if (!actionLock.current) {
                    onClose();
                }
            }
        };

        window.addEventListener(
            "keydown",
            handleKeyDown,
            true
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyDown,
                true
            );
        };
    }, [open, onClose]);

    async function handleOpen(id: string) {
        if (actionLock.current) {
            return;
        }

        actionLock.current = true;
        setBusyId(id);
        setError("");

        try {
            // মূল পেজ ওয়ার্কবুক লোড করবে।
            // সফলভাবে লোড হলে প্যানেল বন্ধ করার দায়িত্বও
            // মূল পেজের থাকবে।
            await onOpen(id);
        } catch (cause) {
            setError(
                errorMessage(
                    cause,
                    "Could not open the workbook."
                )
            );
        } finally {
            actionLock.current = false;
            setBusyId(null);
        }
    }

    async function handleBackup(file: LocalWorkbookSummary) {
        if (actionLock.current) return;
        actionLock.current = true;
        setBusyId(file.id);
        setError("");
        setNotice("");
        try {
            const workbook = await getLocalWorkbook(file.id);
            if (!workbook) throw new Error("Workbook not found.");
            const backup = await createBackupText(workbook);
            const url = URL.createObjectURL(new Blob([backup], { type: "application/json;charset=utf-8" }));
            const link = document.createElement("a");
            link.href = url;
            link.download = sanitizeFileName(`${file.name}.alimxl-backup.json`);
            link.style.display = "none";
            try {
                document.body.appendChild(link);
                link.click();
            } finally {
                link.remove();
                window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
            }
            setNotice("Backup download requested. Check your Downloads folder for the file. Only the last saved data is included.");
        } catch (cause) {
            setError(errorMessage(cause, "Could not create the backup."));
        } finally {
            actionLock.current = false;
            setBusyId(null);
        }
    }

    async function handleRestore(file: File) {
        if (actionLock.current) return;
        actionLock.current = true;
        setBusyId("__backup_restore__");
        setError("");
        setNotice("");
        try {
            if (file.size > MAX_BACKUP_BYTES) throw new Error("Backups are limited to 25 MiB.");
            const workbook = await parseBackupText(await file.text());
            if (!window.confirm(`"${workbook.name}" will be restored as a new copy. Your current work and existing files will not change. Continue?`)) return;
            const saved = await saveLocalWorkbook(workbook);
            await refreshFiles();
            setNotice(`"${saved.name}" was saved as a new copy. Open it from the list.`);
        } catch (cause) {
            setError(errorMessage(cause, "Could not restore the backup."));
        } finally {
            actionLock.current = false;
            setBusyId(null);
        }
    }

    const [writeDocs, setWriteDocs] = useState<WriteDocRow[]>([]);

    useEffect(() => {
        if (!open) {
            return;
        }

        let cancelled = false;

        void Promise.resolve().then(() => {
            if (!cancelled) {
                setWriteDocs(readWriteDocs());
            }
        });

        return () => {
            cancelled = true;
        };
    }, [open]);

    function openWriteDoc(id: string) {
        try {
            const raw = window.localStorage.getItem(WRITE_KEY);
            const store = raw
                ? (JSON.parse(raw) as { docs?: { id?: string }[]; activeId?: string })
                : null;

            if (!store || !Array.isArray(store.docs) || !store.docs.some((d) => d && d.id === id)) {
                setError("Document not found.");
                return;
            }

            store.activeId = id;
            window.localStorage.setItem(WRITE_KEY, JSON.stringify(store));
            router.push("/write");
        } catch (cause) {
            setError(errorMessage(cause, "Could not open the document."));
        }
    }

    function deleteWriteDoc(id: string, name: string) {
        if (actionLock.current) {
            return;
        }

        try {
            const raw = window.localStorage.getItem(WRITE_KEY);
            const store = raw
                ? (JSON.parse(raw) as { docs?: { id?: string }[]; activeId?: string })
                : null;

            if (!store || !Array.isArray(store.docs)) {
                setError("Document list not found.");
                return;
            }

            if (store.docs.length <= 1) {
                setError("Write needs at least one document, so the last one cannot be deleted.");
                return;
            }

            if (!window.confirm(`Delete "${name}"?\n\nThis cannot be undone.`)) {
                return;
            }

            store.docs = store.docs.filter((d) => !(d && d.id === id));

            if (store.activeId === id) {
                store.activeId = (store.docs[0] && store.docs[0].id) || "";
            }

            window.localStorage.setItem(WRITE_KEY, JSON.stringify(store));
            setWriteDocs(readWriteDocs());
            setError("");
        } catch (cause) {
            setError(errorMessage(cause, "Could not delete the document."));
        }
    }

    const { hasFeature } = usePlan();
    const cloudAllowed = hasFeature("cloud-backup");
    const [upgradeOpen, setUpgradeOpen] = useState(false);
    type CloudRow = { id: string; name: string; kind: string; size_bytes: number; updated_at: string };
    const [cloudFiles, setCloudFiles] = useState<CloudRow[]>([]);
    const [cloudState, setCloudState] = useState<"idle" | "loading" | "login" | "error">("idle");
    type CloudQuota = { tier: string; maxFiles: number; maxBytes: number; usedFiles: number; usedBytes: number };
    const [cloudQuota, setCloudQuota] = useState<CloudQuota | null>(null);

    const refreshCloud = useCallback(async () => {
        setCloudState("loading");
        try {
            const res = await fetch("/api/cloud/files", { cache: "no-store" });
            if (res.status === 401) {
                setCloudFiles([]);
                setCloudState("login");
                return;
            }
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || "Could not load the cloud list.");
            setCloudFiles(Array.isArray(json.files) ? json.files : []);
            setCloudQuota(json.quota && typeof json.quota === "object" ? (json.quota as CloudQuota) : null);
            setCloudState("idle");
        } catch {
            setCloudState("error");
        }
    }, []);

    useEffect(() => {
        if (!open) {
            return;
        }

        let cancelled = false;

        void Promise.resolve().then(() => {
            if (!cancelled) {
                return refreshCloud();
            }
        });

        return () => {
            cancelled = true;
        };
    }, [open, refreshCloud]);

    async function handleUpload(file: LocalWorkbookSummary) {
        if (actionLock.current) return;
        if (!hasFeature("cloud-backup")) {
            setUpgradeOpen(true);
            return;
        }
        actionLock.current = true;
        setBusyId(file.id);
        setError("");
        setNotice("");
        try {
            const workbook = await getLocalWorkbook(file.id);
            if (!workbook) throw new Error("Workbook not found.");
            const packed = await packCloudData(workbook);
            const payload = JSON.stringify({ id: file.id, kind: "workbook", name: file.name, data: packed });
            if (new Blob([payload]).size > 3_500_000) throw new Error("This file is too large for cloud save (limit about 3.5 MB after compression).");
            const res = await fetch("/api/cloud/files", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: payload,
            });
            const json = await res.json().catch(() => ({}));
            if (res.status === 401) throw new Error("Please sign in to save to the cloud.");
            if (res.status === 413) throw new Error(json.error || "This file is too large for cloud save (limit about 3.5 MB after compression).");
            if (res.status === 403) {
                setUpgradeOpen(true);
                throw new Error("Saving new files to the cloud is a Pro feature.");
            }
            if (!res.ok) throw new Error(json.error || "Could not save to the cloud.");
            await refreshCloud();
            setNotice(`"${file.name}" was saved to the cloud.`);
        } catch (cause) {
            setError(errorMessage(cause, "Could not save to the cloud."));
        } finally {
            actionLock.current = false;
            setBusyId(null);
        }
    }

    async function handleCloudDownload(row: CloudRow) {
        if (actionLock.current) return;
        actionLock.current = true;
        setBusyId("cloud:" + row.id);
        setError("");
        setNotice("");
        try {
            if (row.id === activeWorkbookId) {
                throw new Error("A cloud copy cannot replace the workbook that is currently open. Open another workbook first.");
            }
            if (files.some((f) => f.id === row.id) && !window.confirm(`"${row.name}" on this device will be replaced by the cloud copy. Continue?`)) {
                return;
            }
            const res = await fetch("/api/cloud/files/" + encodeURIComponent(row.id), { cache: "no-store" });
            const json = await res.json().catch(() => ({}));
            if (!res.ok || !json.file) throw new Error(json.error || "Could not get the file from the cloud.");
            const restored = await unpackCloudData(json.file.data);
            await saveLocalWorkbook(restored as Parameters<typeof saveLocalWorkbook>[0]);
            await refreshFiles();
            setNotice(`"${row.name}" was downloaded to this device. Open it from the list above.`);
        } catch (cause) {
            setError(errorMessage(cause, "Could not get the file from the cloud."));
        } finally {
            actionLock.current = false;
            setBusyId(null);
        }
    }

    async function handleCloudDelete(row: CloudRow) {
        if (actionLock.current) return;
        if (!window.confirm(`Delete "${row.name}" from the cloud?\n\nThe copy on this device will not be deleted. This cannot be undone.`)) return;
        actionLock.current = true;
        setBusyId("cloud:" + row.id);
        setError("");
        setNotice("");
        try {
            const res = await fetch("/api/cloud/files/" + encodeURIComponent(row.id), { method: "DELETE" });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(json.error || "Could not delete from the cloud.");
            await refreshCloud();
        } catch (cause) {
            setError(errorMessage(cause, "Could not delete from the cloud."));
        } finally {
            actionLock.current = false;
            setBusyId(null);
        }
    }

    async function handleDelete(
        file: LocalWorkbookSummary
    ) {
        if (actionLock.current) {
            return;
        }

        if (file.id === activeWorkbookId) {
            setError(
                "The workbook that is currently open cannot be deleted. Open another workbook first."
            );
            return;
        }

        const confirmed = window.confirm(
            `Delete "${file.name}"?\n\nThis cannot be undone.`
        );

        if (!confirmed) {
            return;
        }

        actionLock.current = true;
        setBusyId(file.id);
        setError("");

        try {
            await deleteLocalWorkbook(file.id);

            setFiles((current) =>
                current.filter((item) => item.id !== file.id)
            );
        } catch (cause) {
            setError(
                errorMessage(
                    cause,
                    "Could not delete the workbook."
                )
            );
        } finally {
            actionLock.current = false;
            setBusyId(null);
        }
    }

    if (!open) {
        return null;
    }

    const busy = busyId !== null;

    return (
        <div
            className="fixed inset-0 flex items-center justify-center bg-black/40 p-4"
            style={{ zIndex: 100000 }}
            onKeyDown={(event) => event.stopPropagation()}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="alimxl-my-files-title"
                aria-busy={loading || busy}
                className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-gray-300 bg-white text-gray-900 shadow-2xl"
            >
                <header className="flex items-center justify-between gap-4 border-b border-gray-200 px-5 py-4">
                    <div>
                        <h2
                            id="alimxl-my-files-title"
                            className="text-lg font-bold text-[#106ebe]"
                        >
                            My Files
                        </h2>

                        <p className="mt-1 text-sm text-gray-600">
                            Workbooks saved inside the app on this device
                            
                        </p>
                    </div>

                    <button
                        type="button"
                        autoFocus
                        disabled={busy}
                        onClick={onClose}
                        className="rounded-md border border-gray-300 px-3 py-2 text-sm hover:bg-gray-100 disabled:opacity-50"
                    >
                        Close
                    </button>
                </header>

                <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-5 py-3">
                    <span className="text-sm text-gray-600">
                        {loading
                            ? "Loading list..."
                            : `${files.length} ${files.length === 1 ? "workbook" : "workbooks"}`}
                    </span>

                    <button
                        type="button"
                        disabled={loading || busy}
                        onClick={() => void refreshFiles()}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50"
                    >
                        Refresh list
                    </button>
                </div>

                <div className="border-b border-gray-200 px-5 py-3 text-sm">
                    <input ref={restoreInput} type="file" accept=".json,application/json" className="hidden"
                        aria-label="ALIMXL backup file"
                        onChange={(event) => {
                            const file = event.currentTarget.files?.[0];
                            event.currentTarget.value = "";
                            if (file) void handleRestore(file);
                        }} />
                    <button type="button" disabled={loading || busy}
                        onClick={() => restoreInput.current?.click()}
                        className="rounded-md border border-gray-300 px-3 py-2 disabled:opacity-50">
                        Restore backup
                    </button>
                    <p className="mt-2 text-xs text-gray-600">ALIMXL backup files from this version, up to 25 MiB. Restoring creates a new copy.</p>
                </div>
                {notice && <div role="status" className="mx-5 mt-3 rounded border border-green-200 bg-green-50 p-3 text-sm text-green-900">{notice}</div>}

                {error && (
                    <div
                        role="alert"
                        className="mx-5 mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                    >
                        {error}
                    </div>
                )}

                <div className="min-h-0 flex-1 overflow-y-auto p-5">
                    {loading ? (
                        <p role="status" className="text-sm text-gray-600">
                            Please wait…
                        </p>
                    ) : files.length === 0 ? (
                        <p className="py-8 text-center text-sm text-gray-600">
                            {error
                                ? "Could not load the list. Please refresh."
                                : "No workbooks saved yet."}
                        </p>
                    ) : (
                        <ul className="space-y-3">
                            {files.map((file) => {
                                const isActive =
                                    file.id === activeWorkbookId;

                                return (
                                    <li
                                        key={file.id}
                                        className="rounded-lg border border-gray-200 p-4"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div className="min-w-0 flex-1">
                                                <p className="wrap-break-word font-semibold">
                                                    {file.name}
                                                </p>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    Last saved:{" "}
                                                    {formatDate(file.updatedAt)}
                                                </p>

                                                {isActive && (
                                                    <p className="mt-1 text-xs text-[#106ebe]">
                                                        Currently open
                                                    </p>
                                                )}
                                            </div>

                                            <div className="flex shrink-0 gap-2">
                                                <button type="button" disabled={busy || loading}
                                                    onClick={() => void handleUpload(file)}
                                                    className="rounded-md border border-gray-300 px-3 py-2 text-sm disabled:opacity-50">
                                                    ☁ Cloud
                                                </button>
                                                <button type="button" disabled={busy || loading}
                                                    onClick={() => void handleBackup(file)}
                                                    className="rounded-md border border-gray-300 px-3 py-2 text-sm disabled:opacity-50">
                                                    Backup
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={() =>
                                                        void handleOpen(file.id)
                                                    }
                                                    className="rounded-md bg-[#106ebe] px-3 py-2 text-sm text-white hover:bg-[#005a9e] disabled:opacity-50"
                                                >
                                                    {busyId === file.id
                                                        ? "Please wait"
                                                        : "Open"}
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={busy || isActive}
                                                    onClick={() =>
                                                        void handleDelete(file)
                                                    }
                                                    className="rounded-md border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                <div className="mt-6">
                    <div className="mb-2 flex items-center justify-between gap-3">
                        <h3 className="text-sm font-bold text-[#106ebe]">☁ Saved in the cloud</h3>
                        <button type="button" disabled={busy || cloudState === "loading"}
                            onClick={() => void refreshCloud()}
                            className="rounded-md border border-gray-300 px-3 py-1.5 text-xs hover:bg-gray-100 disabled:opacity-50">
                            Refresh cloud
                        </button>
                    </div>
                    {!cloudAllowed && (
                        <p className="mb-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
                            Saving new files to the cloud is a Pro feature.{" "}
                            <button type="button" onClick={() => setUpgradeOpen(true)} className="font-semibold underline">
                                Activate Pro
                            </button>
                        </p>
                    )}
                    {cloudState === "idle" && cloudQuota && (
                        <p className="mb-2 text-xs text-gray-600">
                            {cloudQuota.tier === "trial" ? "Free trial" : "Pro"} cloud space: {cloudQuota.usedFiles} of {cloudQuota.maxFiles} files · {formatMegabytes(cloudQuota.usedBytes)} of {formatMegabytes(cloudQuota.maxBytes)} used
                        </p>
                    )}
                    {cloudState === "loading" && <p className="text-sm text-gray-600">Loading cloud list…</p>}
                    {cloudState === "login" && <p className="text-sm text-gray-600">Sign in to use cloud files.</p>}
                    {cloudState === "error" && <p className="text-sm text-red-700">Could not load the cloud list. Try refreshing.</p>}
                    {cloudState === "idle" && cloudFiles.length === 0 && (
                        <p className="text-sm text-gray-600">Nothing in the cloud yet. Press “☁ Cloud” next to a workbook above.</p>
                    )}
                    {cloudFiles.length > 0 && (
                        <ul className="space-y-3">
                            {cloudFiles.map((row) => (
                                <li key={row.id} className="rounded-lg border border-gray-200 p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <p className="wrap-break-word font-semibold">{row.name}</p>
                                            <p className="mt-1 text-xs text-gray-500">
                                                Last saved to cloud: {formatDate(row.updated_at)} · {Math.max(1, Math.round(row.size_bytes / 1024))} KB
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 gap-2">
                                            {row.kind === "workbook" && (
                                                <button type="button" disabled={busy}
                                                    onClick={() => void handleCloudDownload(row)}
                                                    className="rounded-md bg-[#106ebe] px-3 py-2 text-sm text-white hover:bg-[#005a9e] disabled:opacity-50">
                                                    {busyId === "cloud:" + row.id ? "Please wait" : "Download to this device"}
                                                </button>
                                            )}
                                            <button type="button" disabled={busy}
                                                onClick={() => void handleCloudDelete(row)}
                                                className="rounded-md border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50">
                                                Delete from cloud
                                            </button>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
                {writeDocs.length > 0 && (
                        <div className="mt-6">
                            <h3 className="mb-2 text-sm font-bold text-[#106ebe]">
                                ALIMXL Write documents
                            </h3>

                            <ul className="space-y-3">
                                {writeDocs.map((doc) => (
                                    <li
                                        key={doc.id}
                                        className="rounded-lg border border-gray-200 p-4"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div className="min-w-0 flex-1">
                                                <p className="wrap-break-word font-semibold">
                                                    {doc.name}
                                                </p>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    {doc.at > 0
                                                        ? "Last saved: " + formatDate(new Date(doc.at).toISOString())
                                                        : "Not saved yet"}
                                                </p>
                                            </div>

                                            <div className="flex shrink-0 gap-2">
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={() => openWriteDoc(doc.id)}
                                                    className="rounded-md bg-[#106ebe] px-3 py-2 text-sm text-white hover:bg-[#005a9e] disabled:opacity-50"
                                                >
                                                    Open
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={() => deleteWriteDoc(doc.id, doc.name)}
                                                    className="rounded-md border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                <footer className="border-t border-gray-200 px-5 py-3 text-xs text-gray-600">
                    Workbooks are stored in this device&apos;s browser storage. With Pro, you can also save them to the cloud and open them on other devices.
                </footer>
            </section>
            <UpgradeDialog open={upgradeOpen} featureId="cloud-backup" onClose={() => setUpgradeOpen(false)} />
        </div>
    );
}