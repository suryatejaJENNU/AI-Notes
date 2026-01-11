import React, { useState, useEffect } from "react";
import "./App-BEAUTIFUL.css";
import VersionControlEditor from "./components/VersionControlEditor";
import LoginPage from "./components/LoginPage";
import api from "./services/api";

/* ================= BEAUTIFUL NOTE CARD ================= */

const BeautifulNoteCard = ({
  note,
  onDelete,
  onEdit,
  onToggleFavorite,
  onShare,
  isShared
}) => {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (isShared) {
      alert("You cannot delete a shared note");
      return;
    }
    if (!confirm("Are you sure you want to delete this note?")) return;
    setIsDeleting(true);
    try {
      await onDelete(note._id);
    } catch {
      setIsDeleting(false);
    }
  };

  return (
    <div className="beautiful-note-card">
      <div className="card-header">
        <h3 className="card-title">{note.title || "Untitled Note"}</h3>

        <button
          onClick={() =>
            isShared
              ? alert("You cannot favorite a shared note")
              : onToggleFavorite(note._id)
          }
          className={`favorite-btn ${note.isFavorite ? "favorited" : ""}`}
          title={note.isFavorite ? "Remove from favorites" : "Add to favorites"}
        >
          {note.isFavorite ? "⭐" : "☆"}
        </button>
      </div>

      <div className="card-content">
        <p className="note-summary">
          {note.summary || note.content?.substring(0, 150) + "..."}
        </p>
      </div>

      <div className="card-footer">
        <span className="card-date">
          📅 {new Date(note.createdAt).toLocaleDateString()}
        </span>
        <span className="note-id">ID: {note._id.substring(0, 8)}...</span>

        <div className="card-actions">
          {/* ✅ EDIT allowed for shared notes */}
          <button
            onClick={() => onEdit(note)}
            className="icon-btn edit-btn"
            title="Edit note"
          >
            ✏️
          </button>

          {/* 📤 SHARE only for owner */}
          {!isShared && (
            <button
              onClick={() => onShare(note)}
              className="icon-btn"
              title="Share note"
            >
              📤
            </button>
          )}

          <button
            onClick={handleDelete}
            className="icon-btn delete-btn"
            title="Delete note"
            disabled={isDeleting}
          >
            {isDeleting ? "⏳" : "🗑️"}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= UI HELPERS ================= */

const EmptyState = ({ onCreateNote }) => (
  <div className="empty-state">
    <div className="empty-icon">📝</div>
    <h2>No Notes Yet</h2>
    <p>Start by creating your first note!</p>
    <button onClick={onCreateNote} className="btn btn-primary btn-large">
      ✨ Create Your First Note
    </button>
  </div>
);

const LoadingSpinner = () => (
  <div className="loading-container">
    <div className="spinner"></div>
    <p>Loading your notes...</p>
  </div>
);

const ErrorDisplay = ({ error, onRetry }) => (
  <div className="error-container">
    <div className="error-icon">⚠️</div>
    <h3>Something went wrong</h3>
    <p>{error}</p>
    <button onClick={onRetry} className="btn btn-retry">
      🔄 Try Again
    </button>
  </div>
);

/* ================= MAIN APP ================= */

function App() {
  const [user, setUser] = useState(null);
  const [notes, setNotes] = useState([]);
  const [sharedNotes, setSharedNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [activeTab, setActiveTab] = useState("all");

// 🔹 Share modal state (ALL REQUIRED)
const [showShareModal, setShowShareModal] = useState(false);
const [shareEmail, setShareEmail] = useState("");
const [shareError, setShareError] = useState("");
const [shareLoading, setShareLoading] = useState(false);
const [shareNoteId, setShareNoteId] = useState(null);


  /* -------- AUTH -------- */

  const handleLogin = (res) => {
    setUser(res.user);
    localStorage.setItem("user", JSON.stringify(res.user));
    localStorage.setItem("token", res.token);
    setLoading(false);
  };

  const handleLogout = () => {
    setUser(null);
    setNotes([]);
    setSharedNotes([]);
    localStorage.clear();
  };

  useEffect(() => {
    const u = localStorage.getItem("user");
    const t = localStorage.getItem("token");
    if (u && t) {
      try {
        setUser(JSON.parse(u));
      } catch {
        localStorage.clear();
      }
    }
    setLoading(false);
  }, []);

  /* -------- NOTES API -------- */

  const fetchNotes = async () => {
    if (!user) return;
    const res = await api.get("/notes");
    setNotes(res.data);
  };

  const fetchSharedNotes = async () => {
    if (!user) return;
    const res = await api.get("/notes/shared");
    setSharedNotes(res.data);
  };

  useEffect(() => {
    if (user) {
      fetchNotes();
      fetchSharedNotes();
    }
  }, [user]);

  const saveNote = async (data) => {
    const res = await api.post("/notes", data);
    setNotes((p) => [res.data, ...p]);
    setIsEditing(false);
    setEditingNote(null);
  };

  const updateNote = async (data) => {
    const res = await api.put(`/notes/${data.originalNoteId}`, data);
    setNotes((p) =>
      p.map((n) => (n._id === res.data._id ? res.data : n))
    );
    setIsEditing(false);
    setEditingNote(null);
  };

  const deleteNote = async (id) => {
    await api.delete(`/notes/${id}`);
    setNotes((p) => p.filter((n) => n._id !== id));
  };

  const toggleFavorite = async (id) => {
    const res = await api.patch(`/notes/${id}/favorite`);
    setNotes((p) => p.map((n) => (n._id === id ? res.data : n)));
  };

  /* -------- SHARE -------- */

  const openShareModal = (note) => {
    setShareNoteId(note._id);
    setShowShareModal(true);
  };

const shareNote = async () => {
  if (!shareEmail) {
    setShareError("Email is required");
    return;
  }

  try {
    setShareLoading(true);
    setShareError("");

    await api.post(`/notes/${shareNoteId}/share`, {
      email: shareEmail
    });

    alert("Note shared successfully");
    setShareEmail("");
    setShowShareModal(false);
  } catch (err) {
    setShareError(
      err.response?.data?.message || "User not found"
    );
  } finally {
    setShareLoading(false);
  }
};


  const filteredNotes =
    activeTab === "favorites"
      ? notes.filter((n) => n.isFavorite)
      : activeTab === "shared"
      ? sharedNotes
      : notes;

  /* -------- RENDER -------- */

  return (
    <div className="beautiful-app">
      {!user ? (
        <LoginPage onLogin={handleLogin} />
      ) : (
        <>
          <header className="beautiful-header">
            <div className="header-content">
              <div className="logo">📝 AI Notes App</div>
              <div className="header-actions">
                <button
                  onClick={() => setIsEditing(true)}
                  className="btn btn-primary"
                >
                  ✨ New Note
                </button>
                <div className="user-menu">
                  <div className="user-avatar">
                    {user?.name?.charAt(0).toUpperCase()}
                  </div>
                  <button
                    onClick={handleLogout}
                    className="btn btn-logout"
                  >
                    🚪 Logout
                  </button>
                </div>
              </div>
            </div>
          </header>

          <div className="tab-navigation">
            <button
              className={`tab-btn ${activeTab === "all" ? "active" : ""}`}
              onClick={() => setActiveTab("all")}
            >
              📚 All Notes ({notes.length})
            </button>
            <button
              className={`tab-btn ${activeTab === "favorites" ? "active" : ""}`}
              onClick={() => setActiveTab("favorites")}
            >
              ⭐ Favorites ({notes.filter((n) => n.isFavorite).length})
            </button>
            <button
              className={`tab-btn ${activeTab === "shared" ? "active" : ""}`}
              onClick={() => setActiveTab("shared")}
            >
              🤝 Shared Notes ({sharedNotes.length})
            </button>
          </div>

          <div className="app-scroll-container">
            <main className="beautiful-main">
              {error && <ErrorDisplay error={error} onRetry={fetchNotes} />}
              {loading && !error && <LoadingSpinner />}

              {!loading &&
                !error &&
                (isEditing ? (
                  <VersionControlEditor
                    note={editingNote}
                    onSave={editingNote ? updateNote : saveNote}
                    onCancel={() => setIsEditing(false)}
                    onNoteUpdate={fetchNotes}
                  />
                ) : filteredNotes.length === 0 ? (
                  <EmptyState onCreateNote={() => setIsEditing(true)} />
                ) : (
                  <>
                    <div className="notes-header">
                      <h2>
                        📚{" "}
                        {activeTab === "favorites"
                          ? "Favorite Notes"
                          : activeTab === "shared"
                          ? "Shared Notes"
                          : "Your Notes"}{" "}
                        ({filteredNotes.length})
                      </h2>
                      <p>
                        {activeTab === "favorites"
                          ? "Your starred notes"
                          : activeTab === "shared"
                          ? "Notes shared with you"
                          : "Click on any note to edit, or create a new one!"}
                      </p>
                    </div>

                    <div className="notes-grid">
                      {filteredNotes.map((note) => (
                        <BeautifulNoteCard
                          key={note._id}
                          note={note}
                          isShared={activeTab === "shared"}
                          onDelete={deleteNote}
                          onEdit={(n) => {
                            setEditingNote(n);
                            setIsEditing(true);
                          }}
                          onToggleFavorite={toggleFavorite}
                          onShare={openShareModal}
                        />
                      ))}
                    </div>
                  </>
                ))}
            </main>

            <footer className="beautiful-footer">
              <p>🚀 AI Notes App - Built with ❤️ and React</p>
            </footer>
          </div>

          {/* SHARE MODAL */}
          {showShareModal && (
            <div className="version-overlay">
              <div className="version-modal">
                <h3 className="modal-title">📤 Share Note</h3>

                <p className="modal-subtitle">
                  Enter the email of the user you want to share this note with
                </p>

                <input
                  type="email"
                  placeholder="example@email.com"
                  value={shareEmail}
                  onChange={(e) => {
                    setShareEmail(e.target.value);
                    setShareError("");
                  }}
                  className="form-input"
                />

                {/* ❌ ERROR MESSAGE */}
                {shareError && (
                  <div className="error-message" style={{ marginTop: "8px" }}>
                    ❌ {shareError}
                  </div>
                )}

                <div className="modal-actions">
                  <button
                    onClick={shareNote}
                    className="btn btn-primary"
                    disabled={shareLoading}
                  >
                    {shareLoading ? "Sharing..." : "📤 Share"}
                  </button>

                  <button
                    onClick={() => {
                      setShowShareModal(false);
                      setShareEmail("");
                      setShareError("");
                    }}
                    className="btn btn-cancel"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

        </>
      )}
    </div>
  );
}

export default App;
