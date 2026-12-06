import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, Eye, LogOut, Mail, Users } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Pencil, RotateCcw } from "lucide-react";
import type { SiteEdit } from "@shared/site-content";
import {
  CSRF_HEADERS,
  adminFetch,
  clearSession,
  sessionActive,
  setSession,
} from "@/lib/admin-session";

interface TrackedEvent {
  id: string;
  type: string;
  payload: any;
  ts: number;
}

const Login: React.FC<{ onLogin: () => void }> = ({ onLogin }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [twoFactor, setTwoFactor] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/config")
      .then((r) => r.json())
      .then((d) => setTwoFactor(!!d.twoFactor))
      .catch(() => {});
  }, []);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...CSRF_HEADERS },
        credentials: "same-origin",
        body: JSON.stringify({ username, password, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Login failed");
        setLoading(false);
        return;
      }
      setSession(data.expiresAt);
      setPassword("");
      onLogin();
    } catch (err) {
      setError("Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-charity-orange-600 to-charity-green-600 p-6">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-charity-neutral-800">
            Tabasamu Admin
          </h1>
          <p className="text-charity-neutral-600">Sign in to /samu dashboard</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Username</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-charity-orange-500"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-charity-orange-500"
            />
          </div>
          {twoFactor && (
            <div>
              <label className="block text-sm font-medium mb-1">
                6-digit code from your authenticator app
              </label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                className="w-full px-4 py-3 border rounded-lg tracking-[0.4em] text-center text-lg focus:ring-2 focus:ring-charity-orange-500"
              />
            </div>
          )}
          {error && <div className="text-red-600 text-sm">{error}</div>}
          <button
            type="submit"
            disabled={loading}
            className="w-full px-6 py-3 bg-charity-orange-600 hover:bg-charity-orange-700 text-white rounded-lg font-bold flex items-center justify-center gap-2"
          >
            {loading ? (
              "Signing in..."
            ) : (
              <>
                Login <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

const AdminDashboard: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
  const [events, setEvents] = useState<TrackedEvent[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [contacts, setContacts] = useState<any[]>([]);
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [volunteers, setVolunteers] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [donations, setDonations] = useState<any[]>([]);
  const [media, setMedia] = useState<any[]>([]);

  const [activeTab, setActiveTab] = useState<string>("site");
  const navigate = useNavigate();

  const [showProgramForm, setShowProgramForm] = useState(false);
  const [newProgram, setNewProgram] = useState({
    title: "",
    slug: "",
    summary: "",
    content: "",
    image: "",
  });

  const [showPostForm, setShowPostForm] = useState(false);
  const [newPost, setNewPost] = useState({
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    cover: "",
  });

  const [showMediaForm, setShowMediaForm] = useState(false);
  const [newMedia, setNewMedia] = useState({ name: "", url: "", meta: "{}" });

  const [editingProgramId, setEditingProgramId] = useState<string>("");
  const [editingPostId, setEditingPostId] = useState<string>("");
  const [editingMediaId, setEditingMediaId] = useState<string>("");

  // the login cookie is sent automatically; this header proves the request
  // comes from our own page (cross-site request forgery protection)
  const getAuthHeaders = (): Record<string, string> => ({ ...CSRF_HEADERS });

  const reloadAll = () => {
    const headers = getAuthHeaders();
    fetch("/api/admin/events", { headers })
      .then((r) => r.json())
      .then((d) => setEvents(d.events || []));
    fetch("/api/admin/stats", { headers })
      .then((r) => r.json())
      .then((d) => setCounts(d.counts || {}));
    fetch("/api/admin/contacts", { headers })
      .then((r) => r.json())
      .then((d) => setContacts(d.contacts || d));
    fetch("/api/admin/newsletter", { headers })
      .then((r) => r.json())
      .then((d) => setSubscribers(d.subscribers || d));
    fetch("/api/admin/volunteers", { headers })
      .then((r) => r.json())
      .then((d) => setVolunteers(d.volunteers || d));
    fetch("/api/admin/programs", { headers })
      .then((r) => r.json())
      .then((d) => setPrograms(d.programs || d));
    fetch("/api/admin/blog", { headers })
      .then((r) => r.json())
      .then((d) => setPosts(d.posts || d));
    fetch("/api/admin/donations", { headers })
      .then((r) => r.json())
      .then((d) => setDonations(d.donations || d));
    fetch("/api/admin/media", { headers })
      .then((r) => r.json())
      .then((d) => setMedia(d.media || d));
  };

  useEffect(() => {
    reloadAll();
  }, []);

  useEffect(() => {
    const es = new EventSource("/api/admin/events/stream");
    es.onmessage = (msg) => {
      try {
        const payload = JSON.parse(msg.data);
        if (payload?.type === "initial_events") setEvents(payload.data || []);
        else if (payload?.resource) reloadAll();
        else setEvents((prev) => [payload, ...prev].slice(0, 500));
      } catch (e) {}
    };
    return () => es.close();
  }, []);

  const total = useMemo(() => events.length, [events]);

  const doDelete = async (path: string) => {
    const headers = getAuthHeaders();
    await fetch(path, { method: "DELETE", headers });
    reloadAll();
  };

  const createProgram = async () => {
    const headers = {
      ...getAuthHeaders(),
      "Content-Type": "application/json",
    } as any;
    await fetch("/api/admin/programs", {
      method: "POST",
      headers,
      body: JSON.stringify(newProgram),
    });
    setShowProgramForm(false);
    setNewProgram({ title: "", slug: "", summary: "", content: "", image: "" });
    reloadAll();
  };

  const createPost = async () => {
    const headers = {
      ...getAuthHeaders(),
      "Content-Type": "application/json",
    } as any;
    await fetch("/api/admin/blog", {
      method: "POST",
      headers,
      body: JSON.stringify(newPost),
    });
    setShowPostForm(false);
    setNewPost({ title: "", slug: "", excerpt: "", content: "", cover: "" });
    reloadAll();
  };

  const createMedia = async () => {
    const headers = {
      ...getAuthHeaders(),
      "Content-Type": "application/json",
    } as any;
    let metaObj = {};
    try {
      metaObj = JSON.parse(newMedia.meta);
    } catch {}
    await fetch("/api/admin/media", {
      method: "POST",
      headers,
      body: JSON.stringify({ ...newMedia, meta: metaObj }),
    });
    setShowMediaForm(false);
    setNewMedia({ name: "", url: "", meta: "{}" });
    reloadAll();
  };

  const backupDb = async () => {
    const headers = getAuthHeaders();
    const res = await fetch("/api/admin/db/backup", {
      method: "POST",
      headers,
    });
    const data = await res.json();
    if (res.ok) alert(`Backup created: ${data.file}`);
    else alert("Backup failed");
  };

  return (
    <div className="min-h-screen bg-charity-neutral-50">
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold">Tabasamu Admin Dashboard</h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                localStorage.setItem("samu_edit", "1");
                navigate("/");
              }}
              className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-white font-semibold flex items-center gap-1.5"
            >
              <Pencil className="h-4 w-4" /> Edit website
            </button>
            <Link
              to="/"
              className="text-charity-orange-600 hover:underline flex items-center gap-1"
            >
              <Eye className="h-4 w-4" /> View Site
            </Link>
            <button
              onClick={async () => {
                await adminFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
                clearSession();
                onLogout();
              }}
              className="px-3 py-1.5 rounded-lg bg-charity-neutral-200 hover:bg-charity-neutral-300 flex items-center gap-1"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-4 space-y-6">
        <div className="flex gap-2 flex-wrap">
          {[
            ["site", "Website edits"],
            ["events", "Recent Activity"],
            ["contacts", "Contacts"],
            ["newsletter", "Subscribers"],
            ["volunteers", "Volunteers"],
            ["programs", "Programs"],
            ["blog", "Blog Posts"],
            ["donations", "Donations"],
            ["media", "Media"],
          ].map((t) => (
            <button
              key={t[0]}
              onClick={() => setActiveTab(t[0] as string)}
              className={`px-3 py-1 rounded ${activeTab === t[0] ? "bg-charity-orange-600 text-white" : "bg-charity-neutral-100"}`}
            >
              {t[1]}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl shadow border overflow-hidden">
          <div className="p-4 font-bold border-b">
            {activeTab === "site" ? "WEBSITE EDITS" : activeTab.toUpperCase()}
          </div>
          <div className="p-4">
            {activeTab === "site" && <WebsiteEditsPanel />}
            {activeTab === "events" && (
              <div className="max-h-[520px] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="bg-charity-neutral-100">
                    <tr>
                      <th className="text-left p-3">Time</th>
                      <th className="text-left p-3">Type</th>
                      <th className="text-left p-3">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.map((e) => (
                      <tr key={e.id} className="border-b last:border-0">
                        <td className="p-3 whitespace-nowrap">
                          {new Date(e.ts).toLocaleString()}
                        </td>
                        <td className="p-3 font-medium">{e.type}</td>
                        <td className="p-3">
                          <pre className="whitespace-pre-wrap text-xs text-charity-neutral-600">
                            {JSON.stringify(e.payload, null, 2)}
                          </pre>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "programs" && (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-bold">Programs</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setShowProgramForm((s) => !s);
                        setEditingProgramId("");
                        if (!showProgramForm)
                          setNewProgram({
                            title: "",
                            slug: "",
                            summary: "",
                            content: "",
                            image: "",
                          });
                      }}
                      className="px-3 py-1 bg-charity-orange-600 text-white rounded"
                    >
                      {showProgramForm ? "Close" : "New Program"}
                    </button>
                    <button
                      onClick={() => backupDb()}
                      className="px-3 py-1 bg-charity-neutral-200 rounded"
                    >
                      Backup DB
                    </button>
                  </div>
                </div>
                {showProgramForm && (
                  <div className="p-4 border rounded mb-4">
                    <input
                      className="w-full mb-2 p-2 border"
                      placeholder="Title"
                      value={newProgram.title}
                      onChange={(e) =>
                        setNewProgram((p) => ({ ...p, title: e.target.value }))
                      }
                    />
                    <input
                      className="w-full mb-2 p-2 border"
                      placeholder="Slug"
                      value={newProgram.slug}
                      onChange={(e) =>
                        setNewProgram((p) => ({ ...p, slug: e.target.value }))
                      }
                    />
                    <input
                      className="w-full mb-2 p-2 border"
                      placeholder="Image URL"
                      value={newProgram.image}
                      onChange={(e) =>
                        setNewProgram((p) => ({ ...p, image: e.target.value }))
                      }
                    />
                    <textarea
                      className="w-full mb-2 p-2 border"
                      placeholder="Summary"
                      value={newProgram.summary}
                      onChange={(e) =>
                        setNewProgram((p) => ({
                          ...p,
                          summary: e.target.value,
                        }))
                      }
                    />
                    <textarea
                      className="w-full mb-2 p-2 border"
                      placeholder="Content"
                      value={newProgram.content}
                      onChange={(e) =>
                        setNewProgram((p) => ({
                          ...p,
                          content: e.target.value,
                        }))
                      }
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          const headers = {
                            ...getAuthHeaders(),
                            "Content-Type": "application/json",
                          } as any;
                          if (editingProgramId) {
                            await fetch(
                              `/api/admin/programs/${editingProgramId}`,
                              {
                                method: "PUT",
                                headers,
                                body: JSON.stringify(newProgram),
                              },
                            );
                          } else {
                            await fetch("/api/admin/programs", {
                              method: "POST",
                              headers,
                              body: JSON.stringify(newProgram),
                            });
                          }
                          setShowProgramForm(false);
                          setNewProgram({
                            title: "",
                            slug: "",
                            summary: "",
                            content: "",
                            image: "",
                          });
                          setEditingProgramId("");
                          reloadAll();
                        }}
                        className="px-4 py-2 bg-charity-orange-600 text-white rounded"
                      >
                        {editingProgramId ? "Update" : "Create"}
                      </button>
                      <button
                        onClick={() => {
                          setShowProgramForm(false);
                          setEditingProgramId("");
                          setNewProgram({
                            title: "",
                            slug: "",
                            summary: "",
                            content: "",
                            image: "",
                          });
                        }}
                        className="px-4 py-2 rounded border"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                <div className="max-h-[520px] overflow-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-charity-neutral-100">
                      <tr>
                        <th className="text-left p-3">Time</th>
                        <th className="text-left p-3">Title</th>
                        <th className="text-left p-3">Slug</th>
                        <th className="p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {programs.map((p) => (
                        <tr key={p.id} className="border-b last:border-0">
                          <td className="p-3 whitespace-nowrap">
                            {new Date(p.ts).toLocaleString()}
                          </td>
                          <td className="p-3">{p.title}</td>
                          <td className="p-3">{p.slug}</td>
                          <td className="p-3">
                            <button
                              onClick={() =>
                                doDelete(`/api/admin/programs/${p.id}`)
                              }
                              className="text-red-600 mr-3"
                            >
                              Delete
                            </button>
                            <button
                              onClick={async () => {
                                const headers = getAuthHeaders();
                                const res = await fetch(
                                  `/api/admin/programs/${p.id}`,
                                  { headers },
                                );
                                const data = await res.json();
                                if (res.ok && data.program) {
                                  setNewProgram({
                                    title: data.program.title || "",
                                    slug: data.program.slug || "",
                                    summary: data.program.summary || "",
                                    content: data.program.content || "",
                                    image: data.program.image || "",
                                  });
                                  setEditingProgramId(p.id);
                                  setShowProgramForm(true);
                                } else {
                                  alert("Failed to load program");
                                }
                              }}
                              className="text-charity-orange-600"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "blog" && (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-bold">Blog Posts</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setShowPostForm((s) => !s);
                        setEditingPostId("");
                        if (!showPostForm)
                          setNewPost({
                            title: "",
                            slug: "",
                            excerpt: "",
                            content: "",
                            cover: "",
                          });
                      }}
                      className="px-3 py-1 bg-charity-orange-600 text-white rounded"
                    >
                      {showPostForm ? "Close" : "New Post"}
                    </button>
                  </div>
                </div>
                {showPostForm && (
                  <div className="p-4 border rounded mb-4">
                    <input
                      className="w-full mb-2 p-2 border"
                      placeholder="Title"
                      value={newPost.title}
                      onChange={(e) =>
                        setNewPost((p) => ({ ...p, title: e.target.value }))
                      }
                    />
                    <input
                      className="w-full mb-2 p-2 border"
                      placeholder="Slug"
                      value={newPost.slug}
                      onChange={(e) =>
                        setNewPost((p) => ({ ...p, slug: e.target.value }))
                      }
                    />
                    <input
                      className="w-full mb-2 p-2 border"
                      placeholder="Cover URL"
                      value={newPost.cover}
                      onChange={(e) =>
                        setNewPost((p) => ({ ...p, cover: e.target.value }))
                      }
                    />
                    <textarea
                      className="w-full mb-2 p-2 border"
                      placeholder="Excerpt"
                      value={newPost.excerpt}
                      onChange={(e) =>
                        setNewPost((p) => ({ ...p, excerpt: e.target.value }))
                      }
                    />
                    <textarea
                      className="w-full mb-2 p-2 border"
                      placeholder="Content"
                      value={newPost.content}
                      onChange={(e) =>
                        setNewPost((p) => ({ ...p, content: e.target.value }))
                      }
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          const headers = {
                            ...getAuthHeaders(),
                            "Content-Type": "application/json",
                          } as any;
                          if (editingPostId) {
                            await fetch(`/api/admin/blog/${editingPostId}`, {
                              method: "PUT",
                              headers,
                              body: JSON.stringify(newPost),
                            });
                          } else {
                            await fetch("/api/admin/blog", {
                              method: "POST",
                              headers,
                              body: JSON.stringify(newPost),
                            });
                          }
                          setShowPostForm(false);
                          setNewPost({
                            title: "",
                            slug: "",
                            excerpt: "",
                            content: "",
                            cover: "",
                          });
                          setEditingPostId("");
                          reloadAll();
                        }}
                        className="px-4 py-2 bg-charity-orange-600 text-white rounded"
                      >
                        {editingPostId ? "Update" : "Create"}
                      </button>
                      <button
                        onClick={() => {
                          setShowPostForm(false);
                          setEditingPostId("");
                          setNewPost({
                            title: "",
                            slug: "",
                            excerpt: "",
                            content: "",
                            cover: "",
                          });
                        }}
                        className="px-4 py-2 rounded border"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                <div className="max-h-[520px] overflow-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-charity-neutral-100">
                      <tr>
                        <th className="text-left p-3">Time</th>
                        <th className="text-left p-3">Title</th>
                        <th className="text-left p-3">Slug</th>
                        <th className="p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {posts.map((b) => (
                        <tr key={b.id} className="border-b last:border-0">
                          <td className="p-3 whitespace-nowrap">
                            {new Date(b.ts).toLocaleString()}
                          </td>
                          <td className="p-3">{b.title}</td>
                          <td className="p-3">{b.slug}</td>
                          <td className="p-3">
                            <button
                              onClick={() =>
                                doDelete(`/api/admin/blog/${b.id}`)
                              }
                              className="text-red-600 mr-3"
                            >
                              Delete
                            </button>
                            <button
                              onClick={async () => {
                                const headers = getAuthHeaders();
                                const res = await fetch(
                                  `/api/admin/blog/${b.id}`,
                                  { headers },
                                );
                                const data = await res.json();
                                if (res.ok && data.post) {
                                  setNewPost({
                                    title: data.post.title || "",
                                    slug: data.post.slug || "",
                                    excerpt: data.post.excerpt || "",
                                    content: data.post.content || "",
                                    cover: data.post.cover || "",
                                  });
                                  setEditingPostId(b.id);
                                  setShowPostForm(true);
                                } else {
                                  alert("Failed to load post");
                                }
                              }}
                              className="text-charity-orange-600"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "media" && (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-bold">Media</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setShowMediaForm((s) => !s);
                        setEditingMediaId("");
                        if (!showMediaForm)
                          setNewMedia({ name: "", url: "", meta: "{}" });
                      }}
                      className="px-3 py-1 bg-charity-orange-600 text-white rounded"
                    >
                      {showMediaForm ? "Close" : "New Media"}
                    </button>
                  </div>
                </div>
                {showMediaForm && (
                  <div className="p-4 border rounded mb-4">
                    <input
                      className="w-full mb-2 p-2 border"
                      placeholder="Name"
                      value={newMedia.name}
                      onChange={(e) =>
                        setNewMedia((m) => ({ ...m, name: e.target.value }))
                      }
                    />
                    <div className="mb-2">
                      <input
                        className="w-full p-2 border"
                        placeholder="Or paste URL"
                        value={newMedia.url}
                        onChange={(e) =>
                          setNewMedia((m) => ({ ...m, url: e.target.value }))
                        }
                      />
                    </div>
                    <div className="mb-2">
                      <label className="block text-sm mb-1">Upload file</label>
                      <input
                        type="file"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const fd = new FormData();
                          fd.append("file", f);
                          const headers = getAuthHeaders();
                          const res = await fetch("/api/admin/media/upload", {
                            method: "POST",
                            body: fd,
                            headers,
                          });
                          const data = await res.json();
                          if (res.ok) {
                            setNewMedia((m) => ({ ...m, url: data.url }));
                          } else {
                            alert("Upload failed");
                          }
                        }}
                      />
                    </div>
                    <textarea
                      className="w-full mb-2 p-2 border"
                      placeholder="Meta JSON"
                      value={newMedia.meta}
                      onChange={(e) =>
                        setNewMedia((m) => ({ ...m, meta: e.target.value }))
                      }
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          const headers = {
                            ...getAuthHeaders(),
                            "Content-Type": "application/json",
                          } as any;
                          let metaObj = {} as any;
                          try {
                            metaObj = JSON.parse(newMedia.meta);
                          } catch {}
                          if (editingMediaId) {
                            await fetch(`/api/admin/media/${editingMediaId}`, {
                              method: "PUT",
                              headers,
                              body: JSON.stringify({
                                name: newMedia.name,
                                url: newMedia.url,
                                meta: metaObj,
                              }),
                            });
                          } else {
                            await fetch("/api/admin/media", {
                              method: "POST",
                              headers,
                              body: JSON.stringify({
                                name: newMedia.name,
                                url: newMedia.url,
                                meta: metaObj,
                              }),
                            });
                          }
                          setShowMediaForm(false);
                          setNewMedia({ name: "", url: "", meta: "{}" });
                          setEditingMediaId("");
                          reloadAll();
                        }}
                        className="px-4 py-2 bg-charity-orange-600 text-white rounded"
                      >
                        {editingMediaId ? "Update" : "Create"}
                      </button>
                      <button
                        onClick={() => {
                          setShowMediaForm(false);
                          setEditingMediaId("");
                          setNewMedia({ name: "", url: "", meta: "{}" });
                        }}
                        className="px-4 py-2 rounded border"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                <div className="max-h-[520px] overflow-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-charity-neutral-100">
                      <tr>
                        <th className="text-left p-3">Time</th>
                        <th className="text-left p-3">Name</th>
                        <th className="text-left p-3">URL</th>
                        <th className="p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {media.map((m) => (
                        <tr key={m.id} className="border-b last:border-0">
                          <td className="p-3 whitespace-nowrap">
                            {new Date(m.ts).toLocaleString()}
                          </td>
                          <td className="p-3">{m.name}</td>
                          <td className="p-3">{m.url}</td>
                          <td className="p-3">
                            <button
                              onClick={() =>
                                doDelete(`/api/admin/media/${m.id}`)
                              }
                              className="text-red-600 mr-3"
                            >
                              Delete
                            </button>
                            <button
                              onClick={async () => {
                                const headers = getAuthHeaders();
                                const res = await fetch(
                                  `/api/admin/media/${m.id}`,
                                  { headers },
                                );
                                const data = await res.json();
                                if (res.ok && data.media) {
                                  setNewMedia({
                                    name: data.media.name || "",
                                    url: data.media.url || "",
                                    meta: data.media.meta
                                      ? JSON.stringify(data.media.meta)
                                      : "{}",
                                  });
                                  setEditingMediaId(m.id);
                                  setShowMediaForm(true);
                                } else {
                                  alert("Failed to load media");
                                }
                              }}
                              className="text-charity-orange-600"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* fallback sections for contacts, newsletter, volunteers, donations use original listing + delete */}

            {activeTab === "contacts" && (
              <div className="max-h-[520px] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="bg-charity-neutral-100">
                    <tr>
                      <th className="text-left p-3">Time</th>
                      <th className="text-left p-3">Name</th>
                      <th className="text-left p-3">Email</th>
                      <th className="text-left p-3">Message</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contacts.map((c) => (
                      <tr key={c.id} className="border-b last:border-0">
                        <td className="p-3 whitespace-nowrap">
                          {new Date(c.ts).toLocaleString()}
                        </td>
                        <td className="p-3">{c.name}</td>
                        <td className="p-3">{c.email}</td>
                        <td className="p-3">{c.message}</td>
                        <td className="p-3">
                          <button
                            onClick={() =>
                              doDelete(`/api/admin/contacts/${c.id}`)
                            }
                            className="text-red-600"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "newsletter" && (
              <div className="max-h-[520px] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="bg-charity-neutral-100">
                    <tr>
                      <th className="text-left p-3">Time</th>
                      <th className="text-left p-3">Email</th>
                      <th className="text-left p-3">Name</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subscribers.map((s) => (
                      <tr key={s.id} className="border-b last:border-0">
                        <td className="p-3 whitespace-nowrap">
                          {new Date(s.ts).toLocaleString()}
                        </td>
                        <td className="p-3">{s.email}</td>
                        <td className="p-3">{s.name}</td>
                        <td className="p-3">
                          <button
                            onClick={() =>
                              doDelete(`/api/admin/newsletter/${s.id}`)
                            }
                            className="text-red-600"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "volunteers" && (
              <div className="max-h-[520px] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="bg-charity-neutral-100">
                    <tr>
                      <th className="text-left p-3">Time</th>
                      <th className="text-left p-3">Name</th>
                      <th className="text-left p-3">Email</th>
                      <th className="text-left p-3">Details</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {volunteers.map((v) => (
                      <tr key={v.id} className="border-b last:border-0">
                        <td className="p-3 whitespace-nowrap">
                          {new Date(v.ts).toLocaleString()}
                        </td>
                        <td className="p-3">{v.name}</td>
                        <td className="p-3">{v.email}</td>
                        <td className="p-3">{v.details}</td>
                        <td className="p-3">
                          <button
                            onClick={() =>
                              doDelete(`/api/admin/volunteers/${v.id}`)
                            }
                            className="text-red-600"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "donations" && (
              <div className="max-h-[520px] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="bg-charity-neutral-100">
                    <tr>
                      <th className="text-left p-3">Time</th>
                      <th className="text-left p-3">Donor</th>
                      <th className="text-left p-3">Amount</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {donations.map((d) => (
                      <tr key={d.id} className="border-b last:border-0">
                        <td className="p-3 whitespace-nowrap">
                          {new Date(d.ts).toLocaleString()}
                        </td>
                        <td className="p-3">{d.donor_name}</td>
                        <td className="p-3">
                          {d.amount} {d.currency}
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() =>
                              doDelete(`/api/admin/donations/${d.id}`)
                            }
                            className="text-red-600"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const kindLabel: Record<SiteEdit["kind"], string> = {
  text: "Text",
  img: "Image",
  href: "Link",
};

/** Every change made with "Edit website", with an undo button for each. */
const WebsiteEditsPanel: React.FC = () => {
  const [edits, setEdits] = useState<SiteEdit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const load = () =>
    fetch("/api/content?fresh=1")
      .then((r) => r.json())
      .then((d) =>
        setEdits(
          [...(d.edits as SiteEdit[])].sort(
            (a, b) => (b.updated_at ?? 0) - (a.updated_at ?? 0),
          ),
        ),
      )
      .catch(() => setError("Could not load website edits"));

  useEffect(() => {
    load();
  }, []);

  const undo = async (e: SiteEdit) => {
    if (!confirm("Put this back to the original?")) return;
    const res = await adminFetch("/api/content", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: e.scope, kind: e.kind, original: e.original }),
    });
    if (!res.ok) return alert("Could not undo. Try logging in again.");
    load();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-sky-50 border border-sky-100 p-4 flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[16rem] text-sm text-charity-neutral-700">
          <p className="font-semibold text-charity-neutral-800 mb-1">
            Edit anything on the website
          </p>
          Click <b>Edit website</b>, then click any text (even a full stop),
          image or link on the real site and change it. Hold <b>Alt</b> or use{" "}
          <b>Browse</b> to open menus or move between pages while editing.
        </div>
        <button
          onClick={() => {
            localStorage.setItem("samu_edit", "1");
            navigate("/");
          }}
          className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-600 text-white font-semibold flex items-center gap-1.5"
        >
          <Pencil className="h-4 w-4" /> Edit website
        </button>
      </div>

      {error && <p className="text-red-600 text-sm">{error}</p>}
      {edits && edits.length === 0 && (
        <p className="text-sm text-charity-neutral-500">
          No changes yet. Everything on the site is showing its original content.
        </p>
      )}
      {edits && edits.length > 0 && (
        <div className="max-h-[520px] overflow-auto">
          <table className="w-full text-sm">
            <thead className="bg-charity-neutral-100 text-left">
              <tr>
                <th className="p-2">Where</th>
                <th className="p-2">What</th>
                <th className="p-2">Original</th>
                <th className="p-2">Now shows</th>
                <th className="p-2">Changed</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {edits.map((e) => (
                <tr key={`${e.scope}|${e.kind}|${e.original}`} className="border-t align-top">
                  <td className="p-2 whitespace-nowrap">
                    {e.scope === "global" ? (
                      "Menu / footer"
                    ) : (
                      <Link to={e.scope} className="text-sky-600 hover:underline">
                        {e.scope}
                      </Link>
                    )}
                  </td>
                  <td className="p-2">{kindLabel[e.kind]}</td>
                  <td className="p-2 max-w-xs text-charity-neutral-500 break-words">
                    {e.original}
                  </td>
                  <td className="p-2 max-w-xs break-words">
                    {e.kind === "img" ? (
                      <img src={e.value} alt="" className="h-12 w-20 object-cover rounded" />
                    ) : e.value === "" ? (
                      <i className="text-charity-neutral-400">(removed)</i>
                    ) : (
                      e.value
                    )}
                  </td>
                  <td className="p-2 whitespace-nowrap text-charity-neutral-500">
                    {e.updated_at ? new Date(e.updated_at).toLocaleString() : ""}
                  </td>
                  <td className="p-2">
                    <button
                      onClick={() => undo(e)}
                      className="flex items-center gap-1 px-2 py-1 rounded bg-charity-neutral-100 hover:bg-charity-neutral-200"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Undo
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const Admin = () => {
  const [auth, setAuth] = useState<boolean>(() => sessionActive());

  // double-check with the server that the login cookie is still valid
  useEffect(() => {
    if (!auth) return;
    adminFetch("/api/auth/session").then((r) => {
      if (!r.ok) setAuth(false);
    });
  }, [auth]);
  return auth ? (
    <AdminDashboard
      onLogout={() => {
        clearSession();
        setAuth(false);
      }}
    />
  ) : (
    <Login onLogin={() => setAuth(true)} />
  );
};

export default Admin;
