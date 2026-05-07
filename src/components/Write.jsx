import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LanguageContext";
import Sidebar from "./Sidebar";
import {
  createAuthorPost,
  deleteAuthorPost,
  getMyPostDetail,
  getTags,
  updateAuthorPost,
} from "../services/postService";
import { suggestTags } from "../services/aiService";

const DEFAULT_CATEGORY_ID = 1;
const MAX_THUMBNAIL_SIZE = 5 * 1024 * 1024;
const ALLOWED_THUMBNAIL_TYPES = [
  "image/jpeg",
  "image/png",
  "image/jpg",
  "image/webp",
  "image/gif",
];

export default function Write() {
  const { t } = useLang();
  const { isAuthenticated, accessToken, user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const draftId = searchParams.get("draftId");
  const tagInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const [title, setTitle] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState("");
  const [contentText, setContentText] = useState("");
  const [isDragOverThumb, setIsDragOverThumb] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [errors, setErrors] = useState({});
  const [allTags, setAllTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [tagQuery, setTagQuery] = useState("");
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [editingPostId, setEditingPostId] = useState(null);
  const [aiSuggestedTags, setAiSuggestedTags] = useState([]);
  const [isAiSuggesting, setIsAiSuggesting] = useState(false);
  const aiSuggestTimerRef = useRef(null);

  const currentUsername = user?.username || "You";
  const currentInitial = currentUsername.charAt(0).toUpperCase() || "Y";
  const lastAutoSavedPayloadRef = useRef("");
  const autosavedDraftIdsRef = useRef(new Set());
  const pendingExitActionRef = useRef(null);
  const initialSnapshotRef = useRef(null);

  const submittedTagNames = useMemo(() => selectedTags, [selectedTags]);
  const textStats = useMemo(() => {
    const words = contentText.trim().split(/\s+/).filter(Boolean).length;
    return {
      words,
      chars: contentText.length,
      readMins: Math.max(1, Math.round(Math.max(words, 1) / 220)),
    };
  }, [contentText]);

  const filteredTagSuggestions = useMemo(() => {
    const query = tagQuery.trim().toLowerCase();
    const chosen = new Set(selectedTags.map((t) => t.toLowerCase()));
    return allTags
      .filter((tag) => !chosen.has(tag.toLowerCase()))
      .filter((tag) => (query ? tag.toLowerCase().includes(query) : true))
      .slice(0, 8);
  }, [allTags, selectedTags, tagQuery]);

  const hasFormData = useMemo(
    () =>
      Boolean(
        title.trim() ||
        thumbnailUrl.trim() ||
        thumbnailFile ||
        contentText.trim() ||
        selectedTags.length > 0,
      ),
    [title, thumbnailUrl, thumbnailFile, contentText, selectedTags],
  );

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login", { replace: true, state: { from: "/write" } });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    setError("");
    setSuccess("");
  }, [title, thumbnailUrl, thumbnailFile, contentText, selectedTags, tagQuery]);

  useEffect(() => {
    if (selectedTags.length > 0) {
      setErrors((prev) => ({ ...prev, tags: undefined }));
    }
  }, [selectedTags]);

  useEffect(() => {
    let mounted = true;
    getTags(60)
      .then((items) => {
        if (!mounted) return;
        const names = (items || [])
          .map((t) => (typeof t === "string" ? t : t?.name))
          .filter(Boolean);
        setAllTags([...new Set(names)]);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !accessToken || !draftId) return;
    let mounted = true;
    getMyPostDetail(accessToken, draftId)
      .then((post) => {
        if (!mounted) return;
        setEditingPostId(post?.id || draftId);
        setTitle(post?.title || "");
        setThumbnailUrl(post?.thumbnailUrl || "");
        setThumbnailPreviewUrl(post?.thumbnailUrl || "");
        setThumbnailFile(null);
        setContentText(post?.content || "");
        setSelectedTags((post?.tags || []).map((t) => t?.name).filter(Boolean));
        initialSnapshotRef.current = {
          title: post?.title || "",
          content: post?.content || "",
          submittedTagNames: (post?.tags || [])
            .map((t) => t?.name)
            .filter(Boolean),
          thumbnailUrl: post?.thumbnailUrl || "",
          categoryId: DEFAULT_CATEGORY_ID,
        };
      })
      .catch((e) => {
        if (!mounted) return;
        setError(e?.message || "Failed to load draft.");
      });
    return () => {
      mounted = false;
    };
  }, [isAuthenticated, accessToken, draftId]);

  useEffect(() => {
    return () => {
      if (thumbnailPreviewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(thumbnailPreviewUrl);
      }
    };
  }, [thumbnailPreviewUrl]);

  // Debounced AI tag suggestion — triggers after user stops typing (1.5s)
  useEffect(() => {
    if (aiSuggestTimerRef.current) clearTimeout(aiSuggestTimerRef.current);
    // Yêu cầu tối thiểu: title ≥ 10 ký tự HOẶC content ≥ 20 ký tự
    const titleLen = title.trim().length;
    const contentLen = contentText.trim().length;
    if (titleLen < 10 && contentLen < 20) {
      setAiSuggestedTags([]);
      return;
    }
    aiSuggestTimerRef.current = setTimeout(async () => {
      setIsAiSuggesting(true);
      try {
        const tags = await suggestTags(title, contentText, accessToken);
        setAiSuggestedTags(tags.filter(Boolean));
      } catch (err) {
        // Không hiện lỗi ra UI nhưng log để debug
        console.debug("[AI suggest-tags]", err?.message ?? err);
      } finally {
        setIsAiSuggesting(false);
      }
    }, 1500);
    return () => clearTimeout(aiSuggestTimerRef.current);
  }, [title, contentText, accessToken]);

  const validateThumbnailFile = (file) => {
    if (!file) return null;
    if (!ALLOWED_THUMBNAIL_TYPES.includes(file.type)) {
      return "Chỉ nhận file JPG, PNG, WEBP hoặc GIF.";
    }
    if (file.size > MAX_THUMBNAIL_SIZE) {
      return "Ảnh thumbnail tối đa 5MB.";
    }
    return null;
  };

  const setThumbnailFromFile = (file) => {
    const invalidMessage = validateThumbnailFile(file);
    if (invalidMessage) {
      setErrors((prev) => ({ ...prev, thumbnailUrl: invalidMessage }));
      return;
    }
    if (thumbnailPreviewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(thumbnailPreviewUrl);
    }
    setThumbnailFile(file);
    setThumbnailPreviewUrl(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, thumbnailUrl: undefined }));
  };

  const addTag = (rawTag) => {
    const value = String(rawTag || "").trim();
    if (!value) return;
    const exists = selectedTags.some(
      (t) => t.toLowerCase() === value.toLowerCase(),
    );
    if (exists) return setTagQuery("");
    setSelectedTags((prev) => [...prev, value]);
    setTagQuery("");
    setShowTagSuggestions(false);
    setTimeout(() => tagInputRef.current?.focus(), 0);
  };

  const validatePublish = () => {
    const e = {};
    if (!title.trim()) e.title = t("write.validationTitle");
    if (!thumbnailFile && !thumbnailUrl.trim())
      e.thumbnailUrl = t("write.validationThumbnail");
    if (!selectedTags.length) e.tags = t("write.validationTag");
    if (!contentText.trim()) e.contentText = t("write.validationContent");
    return e;
  };

  const submitPost = async (
    saveDraft,
    {
      autosave = false,
      resetOnSuccess = true,
      navigateOnPublish = true,
      navigateOnDraft = false,
      autosaveSignature = "",
    } = {},
  ) => {
    if (saveDraft && !autosave && !hasFormData) {
      setErrors({ contentText: t("write.validationAnyForDraft") });
      return;
    }
    if (!saveDraft) {
      const v = validatePublish();
      if (Object.keys(v).length) {
        setErrors(v);
        return;
      }
    }

    const payload = {
      title: title.trim(),
      content: contentText.trim(),
      categoryId: DEFAULT_CATEGORY_ID,
      submittedTagNames,
      thumbnailUrl: thumbnailFile ? null : thumbnailUrl || null,
      thumbnailFile,
      saveDraft,
    };

    try {
      if (autosave) setIsAutoSaving(true);
      else {
        setIsSubmitting(true);
        setError("");
        setSuccess("");
      }

      const res = editingPostId
        ? await updateAuthorPost(accessToken, editingPostId, payload)
        : await createAuthorPost(accessToken, payload);

      if (res?.thumbnailUrl) {
        setThumbnailUrl(res.thumbnailUrl);
        setThumbnailPreviewUrl(res.thumbnailUrl);
      }
      if (thumbnailFile) setThumbnailFile(null);

      if (autosave) {
        lastAutoSavedPayloadRef.current =
          autosaveSignature || JSON.stringify(payload);
        if (!editingPostId && res?.id != null) {
          autosavedDraftIdsRef.current.add(String(res.id));
          setEditingPostId(res.id);
        }
      } else {
        setSuccess(
          saveDraft ? t("write.saveSuccess") : t("write.publishSuccess"),
        );
      }

      if (!autosave && resetOnSuccess) {
        setTitle("");
        setThumbnailUrl("");
        setThumbnailPreviewUrl("");
        setThumbnailFile(null);
        setContentText("");
        setSelectedTags([]);
        setTagQuery("");
      }

      if (!autosave && !saveDraft && navigateOnPublish && res?.id) {
        setTimeout(() => navigate(`/blog/${res.id}`), 300);
      }
      if (!autosave && saveDraft && navigateOnDraft) {
        setTimeout(
          () =>
            navigate("/drafts", {
              state: {
                toast: {
                  type: "success",
                  message: t("write.saveSuccess"),
                  draftId: res?.id || editingPostId || null,
                },
              },
            }),
          200,
        );
      }
    } catch (e) {
      if (!autosave) setError(e?.message || t("write.saveFailed"));
    } finally {
      if (autosave) setIsAutoSaving(false);
      else setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return undefined;
    const intervalId = setInterval(() => {
      if (isSubmitting || isAutoSaving || !hasFormData) return;
      const signature = JSON.stringify({
        title: title.trim(),
        content: contentText.trim(),
        tags: submittedTagNames,
        thumbnailUrl: thumbnailUrl.trim(),
        thumbnailFileName: thumbnailFile?.name || "",
        thumbnailFileSize: thumbnailFile?.size || 0,
        thumbnailFileLastModified: thumbnailFile?.lastModified || 0,
      });
      if (signature === lastAutoSavedPayloadRef.current) return;
      submitPost(true, {
        autosave: true,
        resetOnSuccess: false,
        navigateOnPublish: false,
        autosaveSignature: signature,
      });
    }, 30000);
    return () => clearInterval(intervalId);
  }, [
    isAuthenticated,
    accessToken,
    isSubmitting,
    isAutoSaving,
    hasFormData,
    title,
    contentText,
    submittedTagNames,
    thumbnailUrl,
    thumbnailFile,
  ]);

  const requestExit = (action) => {
    if (!hasFormData) return action?.();
    pendingExitActionRef.current = action;
    setShowExitConfirm(true);
  };

  useEffect(() => {
    const onBeforeUnload = (event) => {
      if (!hasFormData) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasFormData]);

  useEffect(() => {
    const onDocumentClick = (event) => {
      if (!hasFormData) return;
      const anchor = event.target.closest?.("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("http") || href.startsWith("#")) return;
      event.preventDefault();
      requestExit(() => navigate(href));
    };
    document.addEventListener("click", onDocumentClick, true);
    return () => document.removeEventListener("click", onDocumentClick, true);
  }, [hasFormData, navigate]);

  const deleteAutosavedDrafts = async () => {
    const ids = Array.from(autosavedDraftIdsRef.current);
    if (!accessToken || !ids.length) return;
    await Promise.allSettled(
      ids.map((id) => deleteAuthorPost(accessToken, id)),
    );
    autosavedDraftIdsRef.current.clear();
  };

  const runPendingExitAction = () => {
    const action = pendingExitActionRef.current;
    pendingExitActionRef.current = null;
    if (typeof action === "function") action();
  };

  const rollbackToInitialDraft = async () => {
    if (!accessToken || !editingPostId || !initialSnapshotRef.current) return;
    const s = initialSnapshotRef.current;
    await updateAuthorPost(accessToken, editingPostId, {
      title: s.title || "",
      content: s.content || "",
      categoryId: s.categoryId || DEFAULT_CATEGORY_ID,
      submittedTagNames: s.submittedTagNames || [],
      thumbnailUrl: s.thumbnailUrl || null,
      thumbnailFile: null,
      saveDraft: true,
    });
  };

  const handleExitDiscard = async () => {
    try {
      if (editingPostId) {
        await rollbackToInitialDraft();
      } else {
        await deleteAutosavedDrafts();
      }
    } catch (e) {
      setError(e?.message || "Discard failed.");
      return;
    }
    setShowExitConfirm(false);
    runPendingExitAction();
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-1)] flex flex-col relative overflow-hidden">
      <div className="blob blob1" />
      <div className="blob blob2" />
      <div className="blob blob3" />
      <div className="blob blob4" />
      <div className="blob blob5" />
      <Sidebar />

      <div
        className="min-h-screen relative z-10"
        style={{ marginLeft: "var(--sidebar-width, 220px)" }}
      >
        {!isAuthenticated ? null : (
          <div className="min-h-screen px-6 md:px-8 lg:px-10 py-8 flex items-center justify-center">
            <div className="w-full max-w-[860px] max-h-[88vh] rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)]/88 backdrop-blur-sm shadow-2xl overflow-hidden flex flex-col">
              <div className="h-14 px-6 border-b border-[var(--bd-normal)] relative flex items-center justify-center">
                <h2 className="text-lg font-semibold text-[var(--text-1)]">
                  {t("write.title")}
                </h2>
                <button
                  type="button"
                  onClick={() => requestExit(() => navigate(-1))}
                  className="absolute right-6 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[var(--bg-soft)] border border-[var(--bd-normal)] text-[var(--text-3)] hover:text-[var(--text-1)]"
                >
                  x
                </button>
              </div>

              <div className="px-6 py-3.5 border-b border-[var(--bd-normal)] flex items-center gap-3">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-violet-500/20 border border-violet-400/30 flex items-center justify-center font-semibold text-[var(--text-accent)]">
                  {user?.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={currentUsername}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    currentInitial
                  )}
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--text-1)]">
                    {currentUsername}
                  </div>
                  <div className="text-xs text-[var(--text-4)]">
                    {t("write.publicPost")}
                  </div>
                </div>
              </div>

              <div
                className={`p-5 space-y-3.5 overflow-auto ${isDragOverThumb ? "outline outline-2 outline-violet-400/60 outline-offset-[-8px]" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOverThumb(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  const nextTarget = e.relatedTarget;
                  if (!e.currentTarget.contains(nextTarget))
                    setIsDragOverThumb(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOverThumb(false);
                  const file = e.dataTransfer?.files?.[0];
                  if (file) setThumbnailFromFile(file);
                }}
              >
                {(error || success) && (
                  <div className="space-y-2">
                    {error && (
                      <div className="rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-2 text-sm text-[var(--msg-error)]">
                        {error}
                      </div>
                    )}
                    {success && (
                      <div className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-sm text-[var(--msg-success)]">
                        {success}
                      </div>
                    )}
                  </div>
                )}

                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={500}
                  placeholder={t("write.titlePlaceholder")}
                  className={`w-full bg-transparent text-[20px] md:text-[22px] font-semibold leading-tight text-[var(--text-1)] placeholder:text-[var(--text-4)] outline-none rounded-lg border px-3 py-2 ${errors.title ? "border-red-500/70" : "border-transparent focus:border-[var(--bd-input)]"}`}
                />
                {errors.title && (
                  <p className="text-xs text-red-400 -mt-2">{errors.title}</p>
                )}

                <div
                  className={`rounded-xl border border-dashed px-3.5 py-3 transition-colors ${isDragOverThumb ? "border-violet-400/70 bg-violet-500/10" : "border-[var(--bd-normal)] bg-[var(--bg-soft)]"}`}
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div
                      className="w-9 h-9 rounded-lg border border-violet-400/35 bg-violet-500/10 text-[var(--text-accent)] flex items-center justify-center"
                      title="Kéo-thả ảnh vào form"
                    >
                      <svg
                        className="w-4.5 h-4.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M7.5 16.5l3-3 2.25 2.25 3.75-3.75 1.5 1.5M4.5 19.5h15a1.5 1.5 0 001.5-1.5V6A1.5 1.5 0 0019.5 4.5h-15A1.5 1.5 0 003 6v12a1.5 1.5 0 001.5 1.5zM9 9.75h.008v.008H9V9.75z"
                        />
                      </svg>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-9 h-9 rounded-lg border border-violet-400/35 bg-violet-500/10 text-[var(--text-accent)] hover:bg-violet-500/20 flex items-center justify-center"
                      title="Chọn ảnh"
                    >
                      <svg
                        className="w-4.5 h-4.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 5v14m7-7H5"
                        />
                      </svg>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setThumbnailFromFile(file);
                        e.target.value = "";
                      }}
                    />
                  </div>
                  {thumbnailPreviewUrl && (
                    <div className="mt-3 flex items-center gap-3">
                      <img
                        src={thumbnailPreviewUrl}
                        alt="Thumbnail preview"
                        className="w-24 h-24 rounded-lg object-cover border border-[var(--bd-normal)]"
                      />
                      <div className="text-xs text-[var(--text-4)]">
                        {thumbnailFile
                          ? `${thumbnailFile.name} (${Math.max(1, Math.round(thumbnailFile.size / 1024))} KB)`
                          : "Ảnh thumbnail hiện tại"}
                      </div>
                    </div>
                  )}
                </div>
                {errors.thumbnailUrl && (
                  <p className="text-xs text-red-400 -mt-2">
                    {errors.thumbnailUrl}
                  </p>
                )}

                <div className="relative">
                  <div
                    className={`w-full rounded-xl border bg-[var(--bg-card)] px-3 py-2.5 min-h-[44px] flex flex-wrap gap-2 items-center ${errors.tags ? "border-red-500/70" : "border-[var(--bd-normal)]"}`}
                  >
                    {selectedTags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-violet-500/15 border border-violet-400/30 text-xs text-[var(--text-accent)]"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTags((prev) =>
                              prev.filter((t) => t !== tag),
                            )
                          }
                        >
                          x
                        </button>
                      </span>
                    ))}
                    <input
                      ref={tagInputRef}
                      value={tagQuery}
                      onChange={(e) => {
                        setTagQuery(e.target.value);
                        setShowTagSuggestions(true);
                      }}
                      onFocus={() => setShowTagSuggestions(true)}
                      onBlur={() =>
                        setTimeout(() => setShowTagSuggestions(false), 120)
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === ",") {
                          event.preventDefault();
                          if (tagQuery.trim()) addTag(tagQuery);
                          return;
                        }
                        if (
                          event.key === "Backspace" &&
                          !tagQuery &&
                          selectedTags.length > 0
                        )
                          setSelectedTags((prev) => prev.slice(0, -1));
                      }}
                      placeholder={t("write.tagsPlaceholder")}
                      className="flex-1 min-w-[140px] bg-transparent text-sm text-[var(--text-1)] placeholder:text-[var(--text-4)] outline-none"
                    />
                  </div>
                  {showTagSuggestions &&
                    tagQuery.trim() &&
                    filteredTagSuggestions.length > 0 && (
                      <div
                        className="absolute isolate z-[300] top-full left-0 mt-1.5 w-full rounded-xl border border-[var(--bd-normal)] shadow-2xl overflow-hidden"
                        style={{ backgroundColor: "var(--bg-dropdown)" }}
                      >
                        {filteredTagSuggestions.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => addTag(tag)}
                            className="block w-full text-left px-3 py-2.5 text-sm text-[var(--text-1)] hover:bg-[var(--bg-dropdown-hover)]"
                            style={{ backgroundColor: "transparent" }}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
                {errors.tags && (
                  <p className="text-xs text-red-400 mt-1">{errors.tags}</p>
                )}

                {/* AI Tag Suggestions */}
                {(isAiSuggesting || aiSuggestedTags.length > 0) && (
                  <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 px-3.5 py-2.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-accent-muted)]">
                      <svg
                        className="w-3.5 h-3.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.347.346a6.001 6.001 0 01-1.65 1.444A6 6 0 016 12c0-2.21 1.196-4.14 2.97-5.188"
                        />
                      </svg>
                      AI gợi ý tag
                      {isAiSuggesting && (
                        <span className="inline-block w-3 h-3 border border-violet-400/60 border-t-violet-300 rounded-full animate-spin ml-1" />
                      )}
                    </div>
                    {aiSuggestedTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {aiSuggestedTags.map((tag) => {
                          const already = selectedTags.some(
                            (s) => s.toLowerCase() === tag.toLowerCase(),
                          );
                          return (
                            <button
                              key={tag}
                              type="button"
                              disabled={already}
                              onClick={() => {
                                if (!already) {
                                  addTag(tag);
                                  setAiSuggestedTags((prev) =>
                                    prev.filter((t) => t !== tag),
                                  );
                                }
                              }}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-xs transition-colors ${
                                already
                                  ? "border-violet-400/15 bg-violet-500/5 text-[var(--text-accent-dim)] cursor-default"
                                  : "border-violet-400/35 bg-violet-500/10 text-[var(--text-accent)] hover:bg-violet-500/25 cursor-pointer"
                              }`}
                            >
                              {already ? (
                                <svg
                                  className="w-3 h-3"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                              ) : (
                                <svg
                                  className="w-3 h-3"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M12 5v14m7-7H5"
                                  />
                                </svg>
                              )}
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <div
                  className={`rounded-xl border bg-[var(--bg-soft)] overflow-hidden ${errors.contentText ? "border-red-500/70" : "border-[var(--bd-normal)]"}`}
                >
                  <textarea
                    value={contentText}
                    onChange={(e) => setContentText(e.target.value)}
                    placeholder={t("write.contentPlaceholder")}
                    className="w-full h-[40vh] min-h-[240px] max-h-[40vh] resize-none overflow-y-auto px-4 py-3 bg-transparent outline-none text-[14px] leading-7 text-[var(--text-2)] whitespace-pre-wrap"
                  />
                </div>
                {errors.contentText && (
                  <p className="text-xs text-red-400 -mt-2">
                    {errors.contentText}
                  </p>
                )}

                <div className="flex items-center justify-between text-xs text-[var(--text-4)]">
                  <span>
                    {textStats.words} words - {textStats.chars} chars -{" "}
                    {textStats.readMins} min read
                  </span>
                  <span>{t("write.textOnlyMode")}</span>
                </div>
              </div>

              <div className="px-6 py-3.5 border-t border-[var(--bd-normal)] flex items-center justify-end gap-3 bg-[var(--bg-soft)]/60">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => requestExit(() => navigate(-1))}
                  className="px-4 py-2.5 rounded-xl border border-[var(--bd-normal)] hover:bg-[var(--bg-soft)] text-[var(--text-2)] text-sm font-medium disabled:opacity-60"
                >
                  {t("write.cancel")}
                </button>
                <button
                  type="button"
                  disabled={isSubmitting || isAutoSaving}
                  onClick={() =>
                    submitPost(true, {
                      autosave: false,
                      resetOnSuccess: false,
                      navigateOnPublish: false,
                      navigateOnDraft: true,
                    })
                  }
                  className="px-4 py-2.5 rounded-xl border border-[var(--bd-normal)] hover:bg-[var(--bg-soft)] text-[var(--text-2)] text-sm font-medium disabled:opacity-60"
                >
                  {isAutoSaving ? t("write.saving") : t("write.saveDraft")}
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => submitPost(false)}
                  className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold disabled:opacity-60"
                >
                  {isSubmitting ? t("write.submitting") : t("write.publish")}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showExitConfirm && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-[1px]"
            onClick={() => setShowExitConfirm(false)}
          />
          <div className="relative w-full max-w-md rounded-2xl border border-[var(--bd-normal)] bg-[var(--bg-card)] shadow-2xl p-5">
            <h3 className="text-lg font-semibold text-[var(--text-1)]">
              {t("write.exitTitle")}
            </h3>
            <p className="mt-2 text-sm text-[var(--text-3)]">
              {t("write.exitDesc")}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="px-3.5 py-2 rounded-lg border border-[var(--bd-normal)] text-sm text-[var(--text-2)] hover:bg-[var(--bg-soft)]"
              >
                {t("write.continue")}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await submitPost(true, {
                    autosave: false,
                    resetOnSuccess: false,
                    navigateOnPublish: false,
                    navigateOnDraft: true,
                  });
                  setShowExitConfirm(false);
                  runPendingExitAction();
                }}
                className="px-3.5 py-2 rounded-lg border border-violet-500/40 text-sm text-[var(--text-accent)] hover:bg-violet-500/15"
              >
                {t("write.saveDraft")}
              </button>
              <button
                type="button"
                onClick={handleExitDiscard}
                className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-sm font-semibold text-white"
              >
                {t("write.discard")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
