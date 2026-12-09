"use client";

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

    return date.toLocaleString("bn-BD");
}

function errorMessage(
    error: unknown,
    fallback: string
): string {
    return error instanceof Error ? error.message : fallback;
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
                        "ওয়ার্কবুকের তালিকা খোলা যায়নি।"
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
                    "ওয়ার্কবুক খোলা যায়নি।"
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
            if (!workbook) throw new Error("ওয়ার্কবুকটি পাওয়া যায়নি।");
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
            setNotice("ব্যাকআপ ডাউনলোডের অনুরোধ পাঠানো হয়েছে। Downloads-এ ফাইলটি আছে কি না যাচাই করুন। শুধু সর্বশেষ সেভ করা ডেটা অন্তর্ভুক্ত।");
        } catch (cause) {
            setError(errorMessage(cause, "ব্যাকআপ তৈরি করা যায়নি।"));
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
            if (file.size > MAX_BACKUP_BYTES) throw new Error("ব্যাকআপের সীমা ২৫ MiB।");
            const workbook = await parseBackupText(await file.text());
            if (!window.confirm(`"${workbook.name}" নতুন কপি হিসেবে ফিরিয়ে আনবেন? বর্তমান কাজ বা পুরোনো ফাইল বদলাবে না।`)) return;
            const saved = await saveLocalWorkbook(workbook);
            await refreshFiles();
            setNotice(`"${saved.name}" নতুন কপি হিসেবে সেভ হয়েছে। তালিকা থেকে ওপেন করুন।`);
        } catch (cause) {
            setError(errorMessage(cause, "ব্যাকআপ ফিরিয়ে আনা যায়নি।"));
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
                setError("ডকুমেন্টটি পাওয়া যায়নি।");
                return;
            }

            store.activeId = id;
            window.localStorage.setItem(WRITE_KEY, JSON.stringify(store));
            window.location.assign("/write");
        } catch (cause) {
            setError(errorMessage(cause, "ডকুমেন্ট খোলা যায়নি।"));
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
                setError("ডকুমেন্টের তালিকা পাওয়া যায়নি।");
                return;
            }

            if (store.docs.length <= 1) {
                setError("Write-এ অন্তত একটি ডকুমেন্ট থাকতে হবে, তাই শেষটি ডিলিট করা যাবে না।");
                return;
            }

            if (!window.confirm(`"${name}" ডিলিট করবেন?\n\nএই কাজ ফিরিয়ে নেওয়া যাবে না।`)) {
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
            setError(errorMessage(cause, "ডকুমেন্ট ডিলিট করা যায়নি।"));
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
                "বর্তমানে খোলা ওয়ার্কবুক ডিলিট করা যাবে না। আগে অন্য ওয়ার্কবুক খুলুন।"
            );
            return;
        }

        const confirmed = window.confirm(
            `"${file.name}" ডিলিট করবেন?\n\nএই কাজ ফিরিয়ে নেওয়া যাবে না।`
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
                    "ওয়ার্কবুক ডিলিট করা যায়নি।"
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
                            আমার ফাইল
                        </h2>

                        <p className="mt-1 text-sm text-gray-600">
                            এই ডিভাইসে অ্যাপের ভেতরে সেভ করা
                            ওয়ার্কবুক
                        </p>
                    </div>

                    <button
                        type="button"
                        autoFocus
                        disabled={busy}
                        onClick={onClose}
                        className="rounded-md border border-gray-300 px-3 py-2 text-sm hover:bg-gray-100 disabled:opacity-50"
                    >
                        বন্ধ করুন
                    </button>
                </header>

                <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-5 py-3">
                    <span className="text-sm text-gray-600">
                        {loading
                            ? "তালিকা লোড হচ্ছে..."
                            : `${files.length}টি ওয়ার্কবুক`}
                    </span>

                    <button
                        type="button"
                        disabled={loading || busy}
                        onClick={() => void refreshFiles()}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50"
                    >
                        তালিকা রিফ্রেশ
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
                        ব্যাকআপ ফিরিয়ে আনুন
                    </button>
                    <p className="mt-2 text-xs text-gray-600">এই সংস্করণের ALIMXL backup ফাইল, সর্বোচ্চ ২৫ MiB। ফিরিয়ে আনলে নতুন কপি তৈরি হবে।</p>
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
                            অপেক্ষা করুন…
                        </p>
                    ) : files.length === 0 ? (
                        <p className="py-8 text-center text-sm text-gray-600">
                            {error
                                ? "তালিকা পাওয়া যায়নি। আবার রিফ্রেশ করুন।"
                                : "এখনো কোনো ওয়ার্কবুক সেভ করা হয়নি।"}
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
                                                    শেষ সেভ:{" "}
                                                    {formatDate(file.updatedAt)}
                                                </p>

                                                {isActive && (
                                                    <p className="mt-1 text-xs text-[#106ebe]">
                                                        বর্তমানে খোলা আছে
                                                    </p>
                                                )}
                                            </div>

                                            <div className="flex shrink-0 gap-2">
                                                <button type="button" disabled={busy || loading}
                                                    onClick={() => void handleBackup(file)}
                                                    className="rounded-md border border-gray-300 px-3 py-2 text-sm disabled:opacity-50">
                                                    ব্যাকআপ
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
                                                        ? "অপেক্ষা করুন"
                                                        : "ওপেন"}
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={busy || isActive}
                                                    onClick={() =>
                                                        void handleDelete(file)
                                                    }
                                                    className="rounded-md border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
                                                >
                                                    ডিলিট
                                                </button>
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                {writeDocs.length > 0 && (
                        <div className="mt-6">
                            <h3 className="mb-2 text-sm font-bold text-[#106ebe]">
                                ALIMXL Write ডকুমেন্ট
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
                                                        ? "শেষ সেভ: " + formatDate(new Date(doc.at).toISOString())
                                                        : "এখনো সেভ হয়নি"}
                                                </p>
                                            </div>

                                            <div className="flex shrink-0 gap-2">
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={() => openWriteDoc(doc.id)}
                                                    className="rounded-md bg-[#106ebe] px-3 py-2 text-sm text-white hover:bg-[#005a9e] disabled:opacity-50"
                                                >
                                                    ওপেন
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={() => deleteWriteDoc(doc.id, doc.name)}
                                                    className="rounded-md border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
                                                >
                                                    ডিলিট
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
                    এটি ক্লাউড স্টোরেজ নয়। ফাইলগুলো এই ডিভাইসের
                    স্থানীয় ব্রাউজার স্টোরেজে রাখা হচ্ছে।
                </footer>
            </section>
        </div>
    );
}